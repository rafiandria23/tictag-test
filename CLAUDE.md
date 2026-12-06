# Project: Tictag Test

> `AGENTS.md` is a symlink to this file. Edit `CLAUDE.md` only.

## 1. Product Overview

A product warranty-claim system, built as a take-home test in an Nx monorepo. There are two roles:

- **Staff** create and manage products, and approve or reject warranty claims. They work through the REST API directly (Swagger UI or an HTTP client). There is no staff UI.
- **Customers** sign up in the Expo mobile app, browse products, file a warranty claim against a product, and track its status (`pending` → `approved` / `rejected`).

`README.md` holds the run guide and the manual data-seeding steps. There is no deployment setup: no Dockerfile, no Compose file, no cloud configuration.

## 2. Repository Layout

| Path              | Nx project   | What it is                                                                                              |
| ----------------- | ------------ | ------------------------------------------------------------------------------------------------------- |
| `apps/api`        | `api`        | NestJS 12 REST API on Fastify 5, MongoDB through Mongoose 9, JWT auth, CASL authorization (port 3000)   |
| `apps/mobile`     | `mobile`     | Expo 58 / React Native 0.88 customer app: expo-router, RTK Query, React Native Paper (MD3)              |
| `apps/api-e2e`    | `api-e2e`    | Jest + axios e2e against a running API: auth, roles and the claim lifecycle. Runs in CI                 |
| `apps/mobile-e2e` | `mobile-e2e` | Maestro flows (`flows/*.yaml`) run against an installed dev build                                       |
| `tools/scripts`   | —            | `eas-build-pre-install.mjs` and `eas-build-post-install.mjs`, which make EAS Build work in the monorepo |
| `graphify-out/`   | —            | Knowledge graph. Only `graph.json`, `GRAPH_REPORT.md` and `.graphify_labels.json` are committed         |

There is no `libs/` folder. The API and the mobile app share **no code**. Project names are the short, unscoped names in the table (`api`, not `@rafiandria23/...`).

## 3. Architecture Decisions

- **Authentication is global and opt-out.** `AuthGuard` is registered as `APP_GUARD`, so every route requires `Authorization: Bearer <jwt>`. Mark a route with `@Public()` to skip it (metadata key `auth_public`). The guard puts `{ id, role }` (`AuthUser`) on `request.user`. Handlers read it with the `@Auth()` param decorator.
- **Authorization is CASL, applied per controller.** Put `@UseGuards(PolicyGuard)` on the controller and `@CheckPolicy((ability) => ability.can(Action.X, Subject))` on each handler. `AbilityFactory.createForUser()` builds the ability from the role:

  | Role (`UserRole`)                      | `Product`                    | `WarrantyClaim` | `CaslSubject.Dashboard` |
  | -------------------------------------- | ---------------------------- | --------------- | ----------------------- |
  | `staff`                                | create, read, update, delete | read, update    | read                    |
  | `customer` (also the `default` branch) | read                         | create, read    | —                       |

  CASL subjects are the Mongoose schema classes themselves (`Product`, `WarrantyClaim`), string subjects from the `CaslSubject` enum (`casl.constant.ts`), and `'all'`. `PolicyGuard` merges `@CheckPolicy` handlers from the controller class and the route handler; all must pass, otherwise it throws `ForbiddenException`. A route with no policy at either level passes.

- **Staff and customer routes live on separate controllers.**
  - Staff use `/dashboard/*` (`DashboardController` → `DashboardService` → `ProductService`). The class-level `@CheckPolicy(ability => ability.can(Action.Read, CaslSubject.Dashboard))` keeps customers out of every dashboard route, including reads their `Product` / `WarrantyClaim` rules would allow. Keep it there: without it, customers could list every customer's claims.
  - Customers use `/products` and `/warranty-claims` (`ProductController` and `WarrantyClaimController`).
  - Customer claim reads are forced to the caller's own claims: `submitted_by = authUser.id`, set in the controller.
- **Sign-up and sign-in are per role.** The endpoints are `/auth/staffs/*` and `/auth/customers/*`. An account of one role cannot sign in through the other role's endpoint (the API returns 422 with an empty message). The JWT payload is `{ id, role }`, signed with issuer `Tictag` and an expiry of `JWT_EXPIRES_IN` (default `7d`; options built by `jwtModuleOptions` in `jwt.config.ts`). `AuthGuard` returns 401 for an expired token and for any token **without `exp`** (issued before expiry existed). There are no refresh tokens and no server-side revocation; sign-out deletes the token on the device.
- **The four `/auth/*` routes are rate-limited.** `AuthController` carries `@UseGuards(ThrottlerGuard)`: `AUTH_THROTTLER_OPTIONS` in `auth.constant.ts` allows `AuthThrottle.Limit` (10) requests per client IP per `AuthThrottle.Ttl` (60 s). Request 11 gets 429 `Too many attempts! Please try again later.` in the envelope. Counters live in process memory, so they reset on restart and are not shared between instances. No other route is throttled.
- **Passwords live in their own collection.**
  - `users.password` is a unique ObjectId reference to `user_passwords.hash`.
  - A `pre('save')` hook registered in `AuthModule` (`MongooseModule.forFeatureAsync`) bcrypt-hashes `hash` at cost 10. `AuthService` stores the plain password and lets the hook hash it.
  - The hook runs only on `save()` / `create()`.
- **Every response uses one envelope**, successes and errors alike: `{ success, timestamp, metadata?, data? }`.
  - Successes are built with `CommonService.successTimestamp()`.
  - Errors are wrapped by the global catch-all `ExceptionFilter` with `success: false`: `data` is `{ message }` or a validation-error array. Unknown errors become 500 `Oops! Something unexpected occurred.`
- **Business failures are 422.** Not found, already exists, wrong password, wrong role, claim already confirmed, and deleting a product that has claims (`Product has warranty claims!`; claims are customer records, so they are never cascaded away) all throw `UnprocessableEntityException`. 404 and 409 are not used.
- **A claim is confirmed once.**
  - `PATCH /dashboard/warranty-claims/:id/{approve,reject}` only moves a claim out of `pending`. It sets `status`, `confirmed_by` and `confirmed_at`.
  - Any later attempt returns 422 `Warranty claim is already <status>!`.
  - The staff claim list's `status` filter **defaults to `pending`**. The customer list (`CustomerReadAllWarrantyClaimsDto`) has **no default**, so customers see every status; the mobile claim card shows it with `WarrantyClaimStatusChip`.
- **List endpoints share one generic query engine.**
  - `ProductService.readAll` and `readAllWarrantyClaims` remove the pagination and sort keys from the DTO. Every remaining field becomes a filter: strings become case-insensitive `RegExp` built from `_.escapeRegExp(value)` (a literal substring match, never a user-supplied pattern), and the ref fields (`product`, `submitted_by`, `confirmed_by`) become `ObjectId`.
  - `countDocuments` runs in parallel with `find`, giving `metadata.total`.
  - To add a filter, add a field to the DTO. Nothing else changes.
- **The HTTP platform is Fastify** (`@nestjs/platform-fastify`), set up in `main.ts`. Don't import from `express` or add Express middleware.
  - `FastifyAdapter` sets `routerOptions.ignoreTrailingSlash`: the mobile app requests `/products/`, and Fastify routing is otherwise strict.
  - Security headers come from `@fastify/helmet` (`app.register`). Request logs come from an `onResponse` hook that writes `METHOD url status - ms` through Nest's `Logger`.
  - Request types are `FastifyRequest` (`AuthRequest` extends it).
  - Tests that start an HTTP app pass `new FastifyAdapter()` to `createNestApplication()`.
- **Swagger UI is served at `/`**, outside the `/api/v1` global prefix. Response schemas are written by hand per handler (`allOf` + `getSchemaPath(RawSuccessTimestampDto)` + `@ApiExtraModels`). There is no generated client: the mobile app's types are maintained by hand.
- **The mobile app is customer-only.**
  - `app/(app)/_layout.tsx` is the auth gate: if no token is in storage, it calls `router.replace('/auth/sign-in')`.
  - The token is stored with `expo-secure-store` on native and AsyncStorage on web (`utils/storage.ts`).
  - Sign-out is on the Me tab. Any 401 from an authenticated API deletes the token, clears `user.me` and calls `router.replace('/auth/sign-in')` (`services/base-query.ts`). There is no token refresh.
- **Mobile data access is one RTK Query `createApi` per base URL**: `authApi`, `userApi`, `productApi` and `warrantyClaimApi`. `userApi`, `productApi` and `warrantyClaimApi` use `createAuthenticatedBaseQuery(resource)` from `services/base-query.ts` (token header plus 401 sign-out); `authApi` uses a plain `fetchBaseQuery` because its routes are public. Lists use lazy queries with a local `page` state, infinite scroll and pull-to-refresh. There are no cache tags or invalidation, and refresh is manual.
- **Data seeding is manual.** Sign up a staff user, then `POST /api/v1/dashboard/products`. Claims are created from the app (see `README.md`).

## 4. Stack Details

- Node.js 26: `.nvmrc` (`26`) pins it for CI (`node-version-file`) and local version managers; `package.json` sets `"engines": { "node": ">=26" }`.
- Yarn 4.19.0 through Corepack (`packageManager` field), `nodeLinker: node-modules`.
- Nx 24: `nx` and every `@nx/*` package. Targets are mostly inferred by plugins (§7).
- TypeScript 6 (`~6.0.3`, pinned: see §6).
  - `tsconfig.base.json` is **not strict**: `target es2015`, `moduleResolution node`, `experimentalDecorators`, `emitDecoratorMetadata`.
  - `apps/api` is non-strict and compiles to `commonjs` / `es2021`.
  - `apps/mobile` sets `strict: true`.
- **API:** NestJS 12 (`@nestjs/platform-fastify`, `config`, `jwt`, `mongoose`, `swagger`, plus `@nestjs/throttler` 6) on Fastify 5 (`@fastify/helmet`, `@fastify/static` for Swagger UI), Mongoose 9, `@casl/ability` 7, `class-validator` / `class-transformer`, bcrypt, lodash, dayjs, `tipe-apa` (type guards). Built with webpack (`NxAppWebpackPlugin`, `tsc` compiler) to `dist/apps/api`.
- **Mobile:** Expo 58, expo-router 58 (`typedRoutes`), React 19, React Native 0.88, react-native-paper 5 with `@pchmn/expo-material3-theme`, Redux Toolkit 2 / RTK Query, react-hook-form + zod 4, `validator`, `@expo/vector-icons` (MaterialCommunityIcons), `react-native-svg-transformer`, EAS (`eas.json`: `development`, `preview`, `production`).
- **Tests:** Jest 30 (`@nx/jest`, `ts-jest` / `babel-jest`, `jest-expo` preset), `@nestjs/testing`, Testing Library (React Native), Maestro (CLI installed separately) for mobile e2e.
- **Lint and format:** ESLint 9 (pinned: see §6) with flat config: a root `eslint.config.mjs` built on `@nx/eslint-plugin` (`@nx/enforce-module-boundaries`), extended by each project's `eslint.config.mjs`. Prettier 3 (`singleQuote`, `semi`, `trailingComma: all`). EditorConfig: 2 spaces, final newline.
- **CI:** GitHub Actions (`.github/workflows/ci.yml`) on pushes to `main` and on pull requests, structured like `../h3-zoom-test`. Every job starts with the composite action `.github/actions/setup` (Node from `.nvmrc`, pinned Corepack, restored Yarn and per-job Nx caches, `yarn install --immutable`). Jobs:
  - `lint-and-typecheck`: `yarn constraints`, `format:check --all`, `run-many -t lint typecheck`.
  - `test`: `run-many -t test --coverage`, uploading `coverage/apps/{api,mobile}/lcov.info`.
  - `sonar` (after `test`, skipped on fork PRs): SonarCloud reads the coverage (`sonar-project.properties`).
  - `build` (after both): `api:build`. The mobile build is EAS and does not run in CI.
  - `e2e` (after `build`): a `mongo:8` service, the built API on `127.0.0.1:3000`, then `api-e2e:e2e --excludeTaskDependencies`. Maestro does not run in CI (it needs a simulator). Dependencies are updated by Renovate (`renovate.json`, `config:best-practices`): weekly (Monday before 6am UTC), releases at least 3 days old, weekly lockfile maintenance. It auto-merges minor, patch, pin and digest updates for packages at 1.0 or above, except the `nx` group (apply with `nx migrate`) and the `expo sdk` group (Expo, React, React Native; verify a dev build first). Majors get a `major` label; the pinned majors in §6 wait for approval on the Dependency Dashboard.

## 5. Project-Specific Conventions

### Workspace & tooling

- Yarn only. Never use `npm`, `npx` or `pnpm`. Two exceptions: `opencode.json` starts the Nx MCP with `npx nx mcp`, and CI installs a pinned Corepack with `npm install --global corepack@<version>` (Node 25+ no longer bundles it, and Yarn doesn't exist until Corepack runs).
- Run every task through an **existing** Nx target, prefixed with `yarn` (`yarn nx run api:test`). Check `yarn nx show project <name>` first.
  - Don't call raw `tsc`, `webpack`, `expo`, `jest` or `eslint`.
  - Don't add a target that duplicates an inferred one.
  - If a target doesn't exist (only `mobile` has `typecheck`; the API build is the API's typecheck), say so instead of inventing one.
- **All dependencies are declared in the root `package.json`.** `apps/mobile/package.json` repeats the packages the app uses with `"*"` versions, which the Nx Expo plugin and EAS require. When you add a mobile dependency, add it to the root with a real version **and** to `apps/mobile/package.json` as `"*"`.
- `apps/mobile/package.json` scripts `eas-build-pre-install` and `eas-build-post-install` run `tools/scripts/*.mjs` inside EAS Build:
  - The pre-install script copies the root dependencies into the mobile manifest and copies `yarn.lock`.
  - The post-install script symlinks `node_modules`.
  - Don't run them locally.
- Nx upgrades go through `yarn nx migrate`, never a bare version bump. Keep `nx` and every `@nx/*` on the same version.
- Keep the `@nestjs/*` packages on the same major, except `@nestjs/throttler`, which is versioned independently. Keep `expo`, `expo-*`, `jest-expo`, `babel-preset-expo` and `@expo/*` (except `@expo/vector-icons`) on the same SDK line (58). `yarn.config.cjs` enforces all three rules: run `yarn constraints` (`--fix` repairs the Nx versions).
- GitHub Actions `uses:` are pinned to exact release tags (`@v7.0.1`), not SHAs (Renovate ignores `helpers:pinGitHubActionDigests`) and not bare majors. Shared job setup goes in `.github/actions/setup`, not copied into each job. Check workflows with `actionlint` and `zizmor`.

### Environment

- Each app has its own `.env.example`. Copy it to `.env` or `.env.local` next to it. Both are git-ignored.
- **API:**
  - Variables: `API_HOST`, `API_PORT`, `DB_URI`, `DB_USER`, `DB_PASS`, `DB_NAME`, `JWT_SECRET`, `JWT_EXPIRES_IN`.
  - `ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env', '.env.local'] })` resolves these paths **relative to the process cwd**, which is the workspace root under `nx serve`.
  - Factories in `apps/api/src/app/configs/{api,db,jwt}.config.ts` use `registerAs` with `_.defaultTo(process.env.X, default)`. Read values with `configService.get<T>('ns.key')` (`api.host`, `api.port`, `db.uri`, `db.user`, `db.pass`, `db.name`, `jwt.secret`, `jwt.expiresIn`).
- A new API env var needs three changes: a field in its `registerAs` factory (or a new factory added to `load: [...]` in `app.module.ts`), an entry in `apps/api/.env.example`, and a mention in `README.md` if it matters for running the app.
- **Mobile:** only `EXPO_PUBLIC_API_URL`, which must include `/api/v1`. Expo inlines it **at bundle time**, so restart Metro after changing it. On the Android emulator or a device, use `10.0.2.2` or the machine's LAN IP, not `127.0.0.1`. On iOS, the generated `Info.plist` sets `NSAllowsLocalNetworking`, so plain `http://127.0.0.1` works in the simulator.

### API (`apps/api`)

- Feature layout: `src/<feature>/<feature>.{module,controller,service,constant,interface,decorator,guard}.ts`, plus `dtos/*.dto.ts`, `schemas/*.schema.ts`, and colocated `*.spec.ts`. App wiring lives in `src/app/` (`app.module.ts`, `configs/`). Features: `auth`, `casl`, `common`, `dashboard`, `product` (owns `Product` **and** `WarrantyClaim`), `user`.
- Wire format is **snake_case** everywhere: body fields, query params (`page_size`, `sort_by`) and Mongo fields (`first_name`, `submitted_by`, `confirmed_at`). Every schema uses `timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }`. Don't camelCase the contract.
- Collections: `users`, `user_passwords`, `products`, `product_warranty_claims`. Set the name explicitly with `@Schema({ collection })`.
- The global `ValidationPipe` uses `whitelist` and `forbidNonWhitelisted`, so **unknown fields are rejected with 400**. It does **not** set `transform: true` globally. Every input goes through a DTO class with `public readonly` fields, class-validator decorators **and** `@ApiProperty`.
- Query numbers arrive as strings. Coerce them with `@Transform(({ value }) => parseInt(value, 10))`, as `PaginationDto` does. List DTOs extend or compose `PaginationDto` (`page` ≥ 1, `page_size` 1–500, default 10) and `SortDto` (`sort` `asc` | `desc`, default `asc`), plus a `sort_by` enum per resource, where `id` maps to `_id`.
- Derive DTOs with `OmitType`, `PickType` and `PartialType` from `@nestjs/swagger`, not `@nestjs/mapped-types`. For example, `UserSignUpDto` = `OmitType(CreateUserDto, ['role'])` + `password`.
- Constants live in `<feature>.constant.ts` as TypeScript `enum`s with PascalCase members (`PaginationSize.Max`, `WarrantyClaimStatus.Pending`, `PasswordLength.Min`, `AuthMetadataKey.Public`). No magic numbers inline.
- Build every response with `CommonService.successTimestamp({ data, metadata })`. Never return a raw document. Mutations without a payload return `successTimestamp()`.
- Throw `UnprocessableEntityException('<Sentence with exclamation mark!>')` for domain failures, to match the existing messages (`'Product does not exist!'`).
- Services return **Mongoose queries** (`readById`, `readByEmail`) so callers chain `.select()`, `.populate()`, `.lean()` and `.exec()`. Inject models with `@InjectModel(X.name)`.
- **Always exclude the password** when you read or populate users: `.select('-password')` or `populate({ path, select: '-password' })`.
- Document every handler with `@ApiTags(DocsTag.X)`, `@ApiBearerAuth()` (non-public), `@ApiExtraModels(...)` and per-status `@Api*Response({ schema: { allOf: [...] } })`. Copy the block from a sibling handler.
- Use lodash (`_.get`, `_.set`, `_.defaultTo`, `_.omit`) and `tipe-apa` guards, matching the existing code. Use `dayjs` for timestamps.
- Write explicit `public` / `private` modifiers on class members.
- **New resource checklist:** schema in `schemas/`, register it in the feature module's `MongooseModule.forFeature`, add it to `Subject` in `casl/casl.interface.ts`, add rules in `AbilityFactory`, import `CaslModule` in the feature module, add `@UseGuards(PolicyGuard)` + `@CheckPolicy` on the controller, add a `DocsTag` entry and `.addTag()` in `main.ts`.

### Mobile (`apps/mobile`)

- **Routes** live in `src/app/` (expo-router, file-based):
  - `_layout.tsx`: Redux `Provider` → `PaperProvider` → navigation `ThemeProvider` → `Slot`.
  - `index.tsx` redirects to `/products`.
  - `auth/` holds `sign-in` and `sign-up`.
  - `(app)/_layout.tsx` is the auth gate and the `Stack`.
  - `(app)/(tabs)/` holds the `products`, `warranty-claims` and `me` tabs.
  - `(app)/products/[id]`, `(app)/warranty-claims/create` and `(app)/warranty-claims/[id]`.
  - Register any new stack screen in `(app)/_layout.tsx` with a `title` and `headerBackTitleVisible: false`.
- **Folders under `src/`:**
  - `components/<domain>/` (PascalCase files: `ProductCard.tsx`).
  - `services/` (RTK Query APIs).
  - `stores/` (`index.ts` store, `user.ts` slice).
  - `hooks/` (`useAppDispatch`, `useAppSelector`).
  - `interfaces/` (API and entity shapes: `SuccessTimestamp<M, D>`, `ReadAllMetadata`, `Product`, `WarrantyClaim`, `RootState`).
  - `types/` (derived payload types).
  - `constants/` (enums).
  - `validations/` (zod schemas).
  - `utils/`.
- **Components** are `FC`-typed arrow consts with a separately declared `XProps` interface: `const ProductCard: FC<ProductCardProps> = (...) => { ... }`, with a default export. Never `function` components. Route files follow the same pattern (`const SignInScreen: FC = ...`).
- **Imports** are relative. There are no path aliases (`paths` is empty). Use `import type` for type-only imports.
- **UI** uses React Native Paper (MD3) components and the theme from `useMaterial3Theme`, merged with the React Navigation theme through `deepmerge` in the root layout. Icons are `@expo/vector-icons/MaterialCommunityIcons`. Don't add another UI kit.
- **API calls** go only through the RTK Query services. A new `createApi` must be registered in `stores/index.ts`: its reducer under `reducerPath` **and** its middleware. Base URLs are `` `${process.env.EXPO_PUBLIC_API_URL}/<resource>` ``. Authenticated APIs use `baseQuery: createAuthenticatedBaseQuery('<resource>')`; don't copy a `fetchBaseQuery` with its own `prepareHeaders`.
- **Mirror API types by hand.** `interfaces/*.ts` and `constants/*.ts` duplicate API shapes and enums (`SortDirection`, `WarrantyClaimStatus`, `ProductSortProperty`, `WarrantyClaimSortProperty`). Change them in the same commit as the API.
- **Forms** use react-hook-form + `zodResolver`. Client schemas in `validations/` mirror the API DTO rules (e.g. password min 6 = `PasswordLength.Min`, `first_name` required). Keep both sides in sync.
- Use `utils/storage.ts` (`Storage.getItem` / `setItem` / `deleteItem`) for anything persisted. Never call SecureStore or AsyncStorage directly. Keys go in an enum (`AuthStorageKey`).
- SVGs are imported as components (metro `babelTransformerPath`). Jest maps `.svg` to `@nx/expo/plugins/jest/svg-mock`.

### Testing

- **Jest, not vitest.** This overrides the global TypeScript default; the workspace is wired to `@nx/jest`. Don't migrate.
- Unit specs sit next to the source as `*.spec.ts` / `*.spec.tsx`.
  - **API:** use `@nestjs/testing`'s `Test.createTestingModule`. Provide **every** constructor dependency: mock models with `{ provide: getModelToken(X.name), useValue: ... }`, and also mock `JwtService`, `CommonService`, `Reflector` and so on.
  - The existing API specs are Nest CLI scaffolds that register only the class under test, so most likely fail as written. Fix one before relying on it.
  - **Mobile:** use the `jest-expo` preset with `@testing-library/react-native`. `src/test-setup.ts` loads `@testing-library/jest-native/extend-expect`. Testing Library 14 is async: `await render(...)` and `await fireEvent.*`.
  - **Route screens are the exception to colocation:** expo-router turns every file under `src/app/` into a route, so their specs go in `src/__tests__/app/`, mirroring the route path (`src/__tests__/app/auth/sign-in.spec.tsx`). Mock `expo-router`, the RTK Query service module and `utils/storage`.
- Test pure logic directly. Good targets: `AbilityFactory.createForUser`, `PolicyGuard`, `AuthGuard.extractAccessToken` (through `canActivate`), the `ExceptionFilter` mapping, the filter building in `ProductService.readAll*`, and the zod schemas.
- **e2e needs real infrastructure.**
  - `api-e2e`: a running MongoDB plus a running API. Its axios `baseURL` is `http://${HOST ?? '127.0.0.1'}:${PORT ?? '3000'}` (set `PORT` if your `.env.local` moves the API). Pass `--excludeTaskDependencies` when the API is already built and running. Specs sign up their own unique users; keep the sign-ups per run under the auth rate limit (10 per minute).
  - `mobile-e2e`: the Maestro CLI, a dev build installed on a simulator or emulator (`mobile:run-ios` / `mobile:run-android`), a running API and a seeded product (`README.md`). Flows target inputs by `testID`, not by label.

### Git

- Conventional Commits with a scope where one applies: `feat(mobile): …`, `fix(api): …`, `docs(api): …`, `docs(README): …`, `chore: …`, `ci: …`, `deps: …`. Renovate uses `chore(deps): …` / `fix(deps): …`. Put graph refreshes in their own commit: `chore(graphify): refresh knowledge graph`.
- Work on `main`. The `dev` branch has been retired. Push only when asked.
- PRs follow `.github/pull_request_template.md`: a **Description** section and a **Tickets** section with Jira links `RF-XX` (`rafiandria23.atlassian.net`).

## 6. Critical Constraints

- **NEVER return or populate a user without excluding `password`.**
- **NEVER bypass the response envelope.** Every controller result goes through `CommonService.successTimestamp()`, and every error goes through `ExceptionFilter`.
- **NEVER add a route without deciding its access.** Either mark it `@Public()` or give it `PolicyGuard` + `@CheckPolicy`. Authentication alone allows every role.
- **NEVER let customers see other customers' claims.** Customer claim queries must keep `submitted_by = authUser.id`.
- **NEVER change an API enum, field name or response shape on one side only.** Update `apps/api` and the mirrored `apps/mobile/src/{interfaces,constants,validations}` together.
- **NEVER camelCase the wire contract or Mongo fields.**
- **NEVER commit secrets** or real `.env*` files. `SONAR_TOKEN` exists only as a GitHub Actions secret. The `JWT_SECRET` fallback `'tictag'` is for local development only.
- **NEVER use npm, npx or pnpm** (except the two cases in §5).
- Don't add a second UI kit, path aliases, or `function`-style components to `apps/mobile`.
- Don't change authentication (token expiry, refresh, roles) or the claim lifecycle without a `spec.md`. These are architectural changes.
- Known debts. Don't copy these patterns, and fix them only when the task covers them:
  - **Majors pinned by peer ranges** (commit `6cd1db9`). Don't bump them until the blockers ship support:
    - `typescript` 6: `nx` / `@nx/*` (`^6`), `typescript-eslint` (`<6.1.0`), `ts-jest` (`<7`).
    - `eslint` / `@eslint/js` 9: `eslint-plugin-react` (`^9.7` max).
    - `webpack-dev-server` 5: `@nx/webpack` (`^5.0.0`).
    - `@fastify/static` 10: `@nestjs/swagger` (`^10.0.0` max).
- Yarn holds back releases younger than 24 hours (`npmMinimalAgeGate: 1440`). A `YN0016 … quarantined` error means wait, not bypass.

## 7. Dev Commands

```sh
corepack enable && yarn install

# Infra: a MongoDB reachable at DB_URI (default mongodb://127.0.0.1:27017, user/pass tictag)

# Run
yarn nx run api:serve                 # http://127.0.0.1:3000/api/v1, Swagger UI at http://127.0.0.1:3000/
yarn nx run mobile:start              # Expo dev server (press i / a, or scan in Expo Go)
yarn nx run mobile:run-ios            # / mobile:run-android (native build)

# Build
yarn nx run api:build                 # dist/apps/api
yarn nx run mobile:prebuild           # generate native ios/ and android/ projects
yarn nx run mobile:build              # EAS build (needs an Expo account)

# Quality
yarn nx run-many -t lint
yarn nx run-many -t test
yarn nx run api:test --testFile=auth.guard.spec.ts
yarn nx affected -t lint test build
yarn nx format:check --all            # fix with: yarn nx format:write

# e2e
yarn nx run api-e2e:e2e --excludeTaskDependencies   # MongoDB + API running; PORT=4000 if .env.local sets it
yarn nx run mobile-e2e:e2e -- -e PRODUCT_NAME="Maestro Phone"   # Maestro; dev build installed, API running

yarn nx show project <name>           # real target list
yarn nx reset                         # stale Nx cache or daemon
```

Inferred targets come from the plugins in `nx.json`:

- `@nx/webpack`: `build`, `serve`, `preview`
- `@nx/expo`: `start`, `build`, `prebuild`, `serve`, `install`, `export`, `submit`, `run-ios`, `run-android`
- `@nx/eslint`: `lint`
- `@nx/jest`: `test` (excludes `apps/api-e2e`)

Only `api:serve`, `api-e2e:e2e`, `mobile:typecheck` and `mobile-e2e:e2e` are declared in `project.json`.

CI runs every check below, on pushes to `main` and on pull requests only, so run them locally before pushing other branches:

| Check       | Command                                                                                   |
| ----------- | ----------------------------------------------------------------------------------------- |
| Constraints | `yarn constraints`                                                                        |
| Format      | `yarn nx format:check --all`                                                              |
| Lint        | `yarn nx run-many -t lint typecheck`                                                      |
| Unit tests  | `yarn nx run-many -t test`                                                                |
| Build       | `yarn nx run api:build`. The API has no `typecheck` target, so the build is its typecheck |
| API e2e     | MongoDB + the built API running, then `yarn nx run api-e2e:e2e --excludeTaskDependencies` |

## 8. Generated Files (never edit by hand)

- `yarn.lock`: change it only through `yarn`.
- `apps/mobile/expo-env.d.ts` and `apps/mobile/.expo/`: Expo (git-ignored).
- `apps/mobile/ios/` and `apps/mobile/android/`: `mobile:prebuild` output. Regenerate them; don't patch them.
- `dist/`, `coverage/` and `.nx/`: build, test and Nx cache output (git-ignored).
- `graphify-out/**`: `graphify update .`
- In EAS builds, `tools/scripts/eas-build-pre-install.mjs` overwrites `apps/mobile/package.json` deps. Never commit that rewritten manifest.

## 9. Definition of Done (project-specific additions)

On top of the global definition (compiles, tests written and passing, no lint or type errors, nothing broken):

- `yarn nx format:check --all`, `yarn nx run-many -t lint typecheck test` and `yarn nx run api:build` all pass, plus `yarn constraints` and (with MongoDB and the API running) `api-e2e`. CI runs them, but only on `main` and pull requests.
- If an API contract changed (DTO, enum, response shape, route), the mirrored mobile `interfaces/`, `constants/` and `validations/` are updated in the same change, and the Swagger decorators match.
- New routes have an explicit access decision (`@Public()` or `PolicyGuard` + `@CheckPolicy`), plus a matching `AbilityFactory` rule.
- Every new service method, guard, util, hook or component ships with a colocated `*.spec.ts(x)`, with all dependencies mocked.
- New mobile dependencies are in the root `package.json` **and** `apps/mobile/package.json` (`"*"`).
- New env vars are in the config factory, the app's `.env.example`, and the README.
- `graphify update .` has been run after code changes.

## 10. Working Rules

These mirror the owner's global standards, so agents that don't load them follow them too:

- Read this file (and `spec.md`, if a task has one) before starting. State the plan in 2–3 sentences before writing code.
- Do one task at a time. Afterwards, list the files changed and run the relevant test command.
- Ask before adding any new external dependency.
- If a task needs more than 5 files changed, stop and ask for it to be broken down.
- Don't refactor outside the task's scope. Leave `// TODO(refactor): <reason>` and move on.
- Flag any change to a function, method or constructor signature before making it.
- Architectural changes need a `spec.md` before any code.
- **Errors:**
  - In the API, throw NestJS HTTP exceptions (`UnprocessableEntityException` for domain failures, `BadRequestException` for validation) and let `ExceptionFilter` shape them.
  - In the mobile app, handle RTK Query errors at the call site (`.unwrap()` inside `try` / `catch`, or `isError`) and show them in the UI.
  - Never swallow an error silently.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:

- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

## General Guidelines for working with Nx

- For navigating/exploring the workspace, invoke the `nx-workspace` skill first - it has patterns for querying projects, targets, and dependencies
- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- Prefix nx commands with the workspace's package manager (e.g., `pnpm nx build`, `npm exec nx test`) - avoids using globally installed CLI
- You have access to the Nx MCP server and its tools, use them to help the user
- For Nx plugin best practices, check `node_modules/@nx/<plugin>/PLUGIN.md`. Not all plugins have this file - proceed without it if unavailable.
- NEVER guess CLI flags - always check nx_docs or `--help` first when unsure

## Scaffolding & Generators

- For scaffolding tasks (creating apps, libs, project structure, setup), ALWAYS invoke the `nx-generate` skill FIRST before exploring or calling MCP tools

## When to use nx_docs

- USE for: advanced config options, unfamiliar flags, migration guides, plugin configuration, edge cases
- DON'T USE for: basic generator syntax (`nx g @nx/react:app`), standard commands, things you already know
- The `nx-generate` skill handles generator discovery internally - don't call nx_docs just to look up generator syntax

<!-- nx configuration end-->
