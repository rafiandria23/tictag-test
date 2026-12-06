# Graph Report - tictag-test  (2026-12-06)

## Corpus Check
- Corpus is ~15,183 words - fits in a single context window. You may not need a graph.

## Summary
- 1140 nodes · 2204 edges · 138 communities (47 shown, 91 thin omitted)
- Extraction: 97% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 55 edges (avg confidence: 0.85)
- Token cost: 209,573 input · 0 output

## Community Hubs (Navigation)
- Root Runtime Dependencies
- Root Dev Dependencies
- Dashboard Staff Endpoints
- Auth Sign-In/Sign-Up Flow
- Sorting & Pagination DTOs
- Auth Constants & Decorators
- Warranty Claim Creation DTO
- Mobile Claims & Products Tabs
- Mobile TS Config
- Root Package Manifest
- CASL Actions & Abilities
- Expo App Config
- ESLint Configs
- User Password Schema
- Mobile Product Screens
- Dashboard & Product Services
- API Nx Project
- Mobile Auth Storage
- API App Module & Config
- Warranty Claim Status
- Product & Claim DTOs
- Mobile Sign-In/Sign-Up Screens
- Mobile Redux Store
- Mobile Product Components
- GitHub Actions CI
- Mobile Package Manifest
- Mobile Package Dependencies
- README Domain Concepts
- Base TS Config
- API E2E Nx Project
- API Unit Tests
- User Controller
- CASL & Dashboard Modules
- Common Service & Exception Filter
- Pagination Size Limits
- API App TS Config
- API Webpack Build
- Mobile Metro Bundler
- Read All Claims Query
- User Service
- Swagger Docs Tags
- Read All Products Query
- Mobile E2E Nx Project
- Mobile E2E TS Config
- Mobile E2E TS Settings
- API E2E TS Config
- API E2E Spec TS Config
- API TS Config
- API Spec TS Config
- Mobile Nx Project
- Nx Workspace Config
- Renovate Config
- Auth Guard
- API E2E Axios Tests
- Splash Screen Asset
- Mobile Detox E2E
- Mobile Claim Validation
- EAS Build Scripts
- PR Template
- Adaptive Icon Asset
- Favicon Asset
- App Icon Asset
- Mobile Dep: dayjs
- Mobile Dep: deepmerge
- Mobile Dep: expo
- Mobile Dep: expo-build-properties
- Mobile Dep: expo-constants
- Mobile Dep: apps_mobile_package_dependencies_expo_metro_config
- Mobile Dep: expo-secure-store
- Mobile Dep: expo-splash-screen
- Mobile Dep: expo-status-bar
- Mobile Dep: apps_mobile_package_dependencies_expo_vector_icons
- Mobile Dep: jest-expo
- Mobile Dep: lodash
- Mobile Dep: metro-config
- Mobile Dep: metro-resolver
- Mobile Dep: node-fetch
- Mobile Dep: apps_mobile_package_dependencies_nx_devkit
- Mobile Dep: apps_mobile_package_dependencies_nx_eslint
- Mobile Dep: apps_mobile_package_dependencies_nx_jest
- Mobile Dep: apps_mobile_package_dependencies_nx_react
- Mobile Dep: apps_mobile_package_dependencies_nx_web
- Mobile Dep: apps_mobile_package_dependencies_nx_webpack
- Mobile Dep: apps_mobile_package_dependencies_pchmn_expo_material3_theme
- Mobile Dep: react-native
- Mobile Dep: apps_mobile_package_dependencies_react_native_async_storage_async_storage
- Mobile Dep: react-native-paper
- Mobile Dep: react-native-screens
- Mobile Dep: react-native-svg
- Mobile Dep: react-native-svg-transformer
- Mobile Dep: react-native-web
- Mobile Dep: apps_mobile_package_dependencies_react_navigation_native
- Mobile Dep: react-redux
- Mobile Dep: apps_mobile_package_dependencies_reduxjs_toolkit
- Mobile Dep: apps_mobile_package_dependencies_testing_library_jest_native
- Mobile Dep: apps_mobile_package_dependencies_testing_library_react_native
- Mobile Dep: tsconfig-paths
- Mobile Dep: validator
- Mobile Dep: zod
- Babel Root Config
- Root Dep: deepmerge
- Root Dep: package_dependencies_expo_metro_config
- Root Dep: package_dependencies_expo_metro_runtime
- Root Dep: expo-router
- Root Dep: package_dependencies_nestjs_platform_express
- Root Dep: react-dom
- Root Dep: react-hook-form
- Root Dep: zod
- Root Dep: eslint-config-prettier
- Root Dep: eslint-plugin-jsx-a11y
- Root Dep: eslint-plugin-react
- Root Dep: eslint-plugin-react-hooks
- Root Dep: jest
- Root Dep: jest-circus
- Root Dep: jest-environment-jsdom
- Root Dep: jest-environment-node
- Root Dep: package_devdependencies_nx_detox
- Root Dep: package_devdependencies_nx_jest
- Root Dep: package_devdependencies_nx_js
- Root Dep: package_devdependencies_swc_core
- Root Dep: package_devdependencies_testing_library_jest_dom
- Root Dep: package_devdependencies_testing_library_jest_native
- Root Dep: ts-jest
- Root Dep: ts-node
- Root Dep: package_devdependencies_types_lodash
- Root Dep: package_devdependencies_typescript_eslint_parser

## God Nodes (most connected - your core abstractions)
1. `@nestjs/swagger` - 30 edges
2. `@nestjs/common` - 26 edges
3. `ProductService` - 20 edges
4. `CommonService` - 19 edges
5. `CheckPolicy()` - 18 edges
6. `DashboardController` - 18 edges
7. `DashboardService` - 16 edges
8. `ReadAllWarrantyClaimsDto` - 16 edges
9. `ReadAllProductsDto` - 15 edges
10. `UserRole` - 15 edges

## Surprising Connections (you probably didn't know these)
- `AuthUser` --references--> `UserRole`  [EXTRACTED]
  apps/api/src/auth/auth.interface.ts → apps/api/src/user/user.constant.ts
- `PaginationDto` --references--> `Max`  [EXTRACTED]
  apps/api/src/common/dtos/pagination.dto.ts → apps/api/src/common/common.constant.ts
- `ReadAllProductsDto` --references--> `ProductSortProperty`  [EXTRACTED]
  apps/api/src/product/dtos/read-all-products.dto.ts → apps/api/src/product/product.constant.ts
- `ReadAllWarrantyClaimsDto` --references--> `WarrantyClaimSortProperty`  [EXTRACTED]
  apps/api/src/product/dtos/read-all-warranty-claims.dto.ts → apps/api/src/product/product.constant.ts
- `ReadAllWarrantyClaimsDto` --references--> `WarrantyClaimStatus`  [EXTRACTED]
  apps/api/src/product/dtos/read-all-warranty-claims.dto.ts → apps/api/src/product/product.constant.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Warranty Claim Lifecycle (seed, claim, approve/reject)** — readme_staff_role, readme_product, readme_customer_role, readme_warranty_claim, readme_claim_approval, readme_mobile_app [EXTRACTED 1.00]

## Communities (138 total, 91 thin omitted)

### Community 0 - "Root Runtime Dependencies"
Cohesion: 0.04
Nodes (56): dependencies, bcrypt@^6.0.0, @casl/ability@^6.7.3, class-transformer@^0.5.1, class-validator@^0.14.2, expo@53.0.20, expo-build-properties@^0.14.8, expo-linking@^7.1.7 (+48 more)

### Community 1 - "Root Dev Dependencies"
Cohesion: 0.04
Nodes (49): devDependencies, babel-jest@^30.1.2, babel-preset-expo@13.2.3, @config-plugins/detox@^11.0.0, eslint@^9.34.0, eslint-plugin-import@^2.32.0, jest-expo@53.0.9, @nestjs/schematics@^11.0.7 (+41 more)

### Community 2 - "Dashboard Staff Endpoints"
Cohesion: 0.13
Nodes (5): Delete, CheckPolicy(), DashboardController, ReadProductByIdDto, ReadWarrantyClaimByIdDto

### Community 3 - "Auth Sign-In/Sign-Up Flow"
Cohesion: 0.10
Nodes (6): AuthController, Public(), AuthService, UserSignInDto, UserSignUpDto, CreateUserDto

### Community 4 - "Sorting & Pagination DTOs"
Cohesion: 0.10
Nodes (19): SortDirection, Asc, Desc, SortDto, CreateProductDto, UpdateProductDto, ProductSortProperty, CreatedAt (+11 more)

### Community 5 - "Auth Constants & Decorators"
Cohesion: 0.13
Nodes (15): AuthMetadataKey, Public, PasswordLength, Min, Auth, AuthRequest, AuthUser, AuthTokenDto (+7 more)

### Community 7 - "Mobile Claims & Products Tabs"
Cohesion: 0.13
Nodes (23): WarrantyClaimsTabScreen(), WarrantyClaimCard(), SortDirection, Asc, Desc, ProductSortProperty, CreatedAt, Id (+15 more)

### Community 8 - "Mobile TS Config"
Cohesion: 0.07
Nodes (27): compilerOptions, outDir, types, exclude, extends, files, include, compilerOptions (+19 more)

### Community 9 - "Root Package Manifest"
Cohesion: 0.07
Nodes (29): dayjs@^1.11.18, expo-constants@^17.1.7, expo-status-bar@^2.2.3, morgan@^1.10.1, @pchmn/expo-material3-theme@^1.3.2, react-native-screens@^4.15.4, react-redux@^9.2.0, @expo/cli@0.24.20 (+21 more)

### Community 10 - "CASL Actions & Abilities"
Cohesion: 0.12
Nodes (14): Action, Create, Read, Update, CaslMetadataKey, CheckPolicy, AppAbility, PolicyHandler (+6 more)

### Community 11 - "Expo App Config"
Cohesion: 0.07
Nodes (26): backgroundColor, foregroundImage, adaptiveIcon, typedRoutes, expo, android, assetBundlePatterns, experiments (+18 more)

### Community 12 - "ESLint Configs"
Cohesion: 0.09
Nodes (18): extends, ignorePatterns, overrides, extends, ignorePatterns, overrides, extends, ignorePatterns (+10 more)

### Community 13 - "User Password Schema"
Cohesion: 0.19
Nodes (10): UserPassword, UserPasswordDocument, UserPasswordSchema, CommonModule, User, UserSchema, UserModule, bcrypt (+2 more)

### Community 14 - "Mobile Product Screens"
Cohesion: 0.18
Nodes (6): ProductsTabScreen(), CreateWarrantyClaimScreen(), WarrantyClaimDetailsScreen(), ProductCard(), WarrantyClaimStatusChip(), warrantyClaimApi

### Community 16 - "API Nx Project"
Cohesion: 0.11
Nodes (18): development, production, buildTarget, name, buildTarget, runBuildTargetDependencies, buildTarget, projectType (+10 more)

### Community 17 - "Mobile Auth Storage"
Cohesion: 0.19
Nodes (7): MeTabScreen(), AuthStorageKey, AccessToken, useAppDispatch(), useAppSelector, userApi, Storage

### Community 18 - "API App Module & Config"
Cohesion: 0.20
Nodes (5): AppModule, AuthModule, @nestjs/config, @nestjs/core, @nestjs/jwt

### Community 19 - "Warranty Claim Status"
Cohesion: 0.16
Nodes (9): WarrantyClaimStatus, Approved, Pending, Rejected, Product, ProductDocument, WarrantyClaim, WarrantyClaimDocument (+1 more)

### Community 20 - "Product & Claim DTOs"
Cohesion: 0.23
Nodes (6): ProductDto, WarrantyClaimDto, UserDto, UserRole, Customer, Staff

### Community 21 - "Mobile Sign-In/Sign-Up Screens"
Cohesion: 0.26
Nodes (6): AuthToken, SignUpPayload, authApi, SignInPayload, SignInValidationSchema, SignUpValidationSchema

### Community 22 - "Mobile Redux Store"
Cohesion: 0.19
Nodes (6): AppDispatch, RootState, UserState, store, initialState, userSlice

### Community 23 - "Mobile Product Components"
Cohesion: 0.22
Nodes (12): ProductCardProps, WarrantyClaimCardProps, WarrantyClaimStatusChipProps, WarrantyClaimStatus, Approved, Pending, Rejected, CreateWarrantyClaimPayload (+4 more)

### Community 24 - "GitHub Actions CI"
Cohesion: 0.12
Nodes (15): runs-on, steps, SONAR_TOKEN, jobs, ci, name, on, push (+7 more)

### Community 25 - "Mobile Package Manifest"
Cohesion: 0.13
Nodes (14): expo-linking@*, expo-router@*, fs-extra@*, react@*, tslib@*, devDependencies, expo-linking, expo-router (+6 more)

### Community 26 - "Mobile Package Dependencies"
Cohesion: 0.13
Nodes (15): dependencies, chalk@*, enhanced-resolve@*, @hookform/resolvers@*, @nx/js@*, react-dom@*, react-hook-form@*, react-native-safe-area-context@* (+7 more)

### Community 27 - "README Domain Concepts"
Cohesion: 0.17
Nodes (15): API App (apps/api), API Docs (served at /), Approve/Reject Warranty Claim (pending status, PATCH), Customer Role, Data Seeding Guide, .env.example Environment Variables, GitHub Actions CI Workflow (ci.yaml), MIT License (+7 more)

### Community 28 - "Base TS Config"
Cohesion: 0.13
Nodes (15): compilerOptions, baseUrl, declaration, emitDecoratorMetadata, experimentalDecorators, importHelpers, lib, module (+7 more)

### Community 29 - "API E2E Nx Project"
Cohesion: 0.15
Nodes (12): dependsOn, executor, options, outputs, implicitDependencies, name, jestConfig, passWithNoTests (+4 more)

### Community 30 - "API Unit Tests"
Cohesion: 0.15
Nodes (3): ProductController, @nestjs/testing@^11.1.6, @nestjs/testing

### Community 32 - "CASL & Dashboard Modules"
Cohesion: 0.26
Nodes (6): CaslModule, DashboardModule, ProductModule, ProductSchema, WarrantyClaimSchema, @nestjs/common

### Community 35 - "Pagination Size Limits"
Cohesion: 0.20
Nodes (5): PaginationSize, Default, Max, Min, PaginationDto

### Community 36 - "API App TS Config"
Cohesion: 0.20
Nodes (9): compilerOptions, emitDecoratorMetadata, module, outDir, target, types, exclude, extends (+1 more)

### Community 37 - "API Webpack Build"
Cohesion: 0.22
Nodes (4): { join }, { NxAppWebpackPlugin }, [workspaceRoot, projectRoot], [workspaceRoot, projectRoot]

### Community 38 - "Mobile Metro Bundler"
Cohesion: 0.20
Nodes (7): customConfig, defaultConfig, { getDefaultConfig }, { mergeConfig }, { withNxMetro }, @nx/expo@^21.4.1, @nx/expo

### Community 41 - "Swagger Docs Tags"
Cohesion: 0.25
Nodes (7): DocsTag, Auth, Dashboard, Product, User, PaginationPage, Min

### Community 43 - "Mobile E2E Nx Project"
Cohesion: 0.25
Nodes (7): implicitDependencies, name, projectType, $schema, sourceRoot, tags, // targets

### Community 44 - "Mobile E2E TS Config"
Cohesion: 0.25
Nodes (6): extends, files, include, references, compileOnSave, exclude

### Community 45 - "Mobile E2E TS Settings"
Cohesion: 0.25
Nodes (7): compilerOptions, allowJs, outDir, sourceMap, types, extends, include

### Community 46 - "API E2E TS Config"
Cohesion: 0.29
Nodes (6): compilerOptions, esModuleInterop, extends, files, include, references

### Community 47 - "API E2E Spec TS Config"
Cohesion: 0.29
Nodes (6): compilerOptions, module, outDir, types, extends, include

### Community 48 - "API TS Config"
Cohesion: 0.29
Nodes (6): compilerOptions, esModuleInterop, extends, files, include, references

### Community 49 - "API Spec TS Config"
Cohesion: 0.29
Nodes (6): compilerOptions, module, outDir, types, extends, include

### Community 50 - "Mobile Nx Project"
Cohesion: 0.29
Nodes (6): name, projectType, $schema, sourceRoot, tags, // targets

### Community 51 - "Nx Workspace Config"
Cohesion: 0.29
Nodes (6): namedInputs, default, production, sharedGlobals, plugins, $schema

### Community 52 - "Renovate Config"
Cohesion: 0.29
Nodes (6): config:base, :dependencyDashboard, extends, labels, packageRules, $schema

### Community 55 - "Splash Screen Asset"
Cohesion: 0.50
Nodes (4): Mobile App Splash Screen Image, Concentric Circles on Grid Placeholder Logo, Expo Default Template Splash Asset, Minimal White Portrait Splash Design (1284x2778)

### Community 58 - "EAS Build Scripts"
Cohesion: 0.67
Nodes (3): scripts, eas-build-post-install, eas-build-pre-install

## Ambiguous Edges - Review These
- `Mobile App Favicon (isometric cube stack icon)` → `Expo Default Template Favicon (placeholder branding)`  [AMBIGUOUS]
  apps/mobile/assets/favicon.png · relation: semantically_similar_to

## Knowledge Gaps
- **64 isolated node(s):** `Min`, `Public`, `Create`, `Read`, `Update` (+59 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 416 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **91 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@nx/expo` connect `Mobile Metro Bundler` to `Root Package Manifest`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **What connects `Min`, `Public`, `Create` to the rest of the system?**
  _64 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Root Runtime Dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.03571428571428571 - nodes in this community are weakly interconnected._
- **Why does `metro-config` connect `Mobile Dep: metro-config` to `Mobile Package Manifest`, `Mobile Metro Bundler`?**
  _High betweenness centrality (0.070) - this node is a cross-community bridge._
- **Should `Root Dev Dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.04081632653061224 - nodes in this community are weakly interconnected._
- **Why does `@nestjs/common` connect `CASL & Dashboard Modules` to `Root Runtime Dependencies`, `Common Service & Exception Filter`, `Sorting & Pagination DTOs`, `Auth Constants & Decorators`, `Root Package Manifest`, `CASL Actions & Abilities`, `User Password Schema`, `API App Module & Config`, `Product & Claim DTOs`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Mobile App Favicon (isometric cube stack icon)` and `Expo Default Template Favicon (placeholder branding)`?**
  _Edge tagged AMBIGUOUS (relation: semantically_similar_to) - confidence is low._