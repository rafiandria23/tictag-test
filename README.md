# Tictag Test

[![CI](https://github.com/rafiandria23/tictag-test/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rafiandria23/tictag-test/actions/workflows/ci.yml)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=rafiandria23_tictag-test&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=rafiandria23_tictag-test)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=rafiandria23_tictag-test&metric=coverage)](https://sonarcloud.io/summary/new_code?id=rafiandria23_tictag-test)

Test for Tictag.

## Apps

- [API](apps/api/)
- [Mobile](apps/mobile/)

## Environment

Environment variables are available in `.env.example` file inside each app. Please note that for mobile app, I recommend to use machine's IP address for the API base URL, especially when running Android emulator.

Access tokens expire after `JWT_EXPIRES_IN` (default `7d`, any duration such as `30m`, `1h` or `7d`). When a token expires, the API returns 401 and the mobile app sends the user back to sign in.

## Quick Start

```zsh
# Install Nx CLI
yarn add --global nx

# Install project dependencies
yarn

# Run API
nx run api:serve

# Run Mobile
nx run mobile:start
```

## Guides

### Data Seeding

1. Send an HTTP POST request to sign up as a staff to create an account with `staff` role. Sign-up and sign-in allow 10 requests per minute per IP; more return 429.
2. Send an HTTP POST request to create products.

### Create Warranty Claim

1. Sign up as a customer to create an account with `customer` role, this can also be done via the mobile app.
2. In the the mobile app, press on one of the product cards you've created earlier and hit the **Claim warranty** button to create a claim.

### Approve/Reject a Warranty Claim

1. Once the claim has been made, the default status is `pending`. Send an HTTP PATCH request to approve/reject a claim.
2. In the mobile app, pull down the **Warranty Claims** tab screen to refresh the list.

### Mobile E2E (Maestro)

The flows in `apps/mobile-e2e/flows` drive the app from the outside: sign up as a customer, then file a claim against a seeded product.

1. Install the [Maestro CLI](https://docs.maestro.dev/getting-started/installing-maestro).
2. Run MongoDB and the API (`yarn nx run api:serve`), and seed one product (see **Data Seeding**).
3. Install a dev build on a simulator or emulator: `yarn nx run mobile:run-ios` (or `mobile:run-android`).
4. Run the flows, passing the seeded product's name:

```zsh
yarn nx run mobile-e2e:e2e -- -e PRODUCT_NAME="Maestro Phone"
```

## API Docs

Available at `/`.

## License

[MIT](LICENSE)
