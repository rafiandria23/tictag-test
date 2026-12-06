// Yarn constraints (https://yarnpkg.com/features/constraints), checked in CI
// by `yarn constraints`; `yarn constraints --fix` applies the fixable ones.
//
// Renovate groups these families for regular updates, but vulnerability PRs
// bypass grouping and can bump one package alone, so enforce lockstep here.

/** Major version of a range such as `^12.0.0`, `~6.0.3` or `58.1.1`. */
const major = (range) => range.match(/\d+/)?.[0];

// NestJS packages that are versioned independently of the framework.
const NEST_EXEMPT = new Set(['@nestjs/throttler']);

// Expo packages that are versioned independently of the SDK.
const EXPO_SDK_EXEMPT = new Set(['@expo/vector-icons']);

const isExpoSdkPackage = (ident) =>
  !EXPO_SDK_EXEMPT.has(ident) &&
  (ident.startsWith('expo-') ||
    ident.startsWith('@expo/') ||
    ident === 'jest-expo' ||
    ident === 'babel-preset-expo');

module.exports = {
  async constraints({ Yarn }) {
    const root = Yarn.workspace({ cwd: '.' });

    // nx and every @nx/* plugin on one exact version (upgrade via `nx migrate`).
    const nx = Yarn.dependency({ workspace: root, ident: 'nx' });
    if (nx) {
      for (const dependency of Yarn.dependencies({ workspace: root })) {
        if (dependency.ident.startsWith('@nx/')) {
          dependency.update(nx.range);
        }
      }
    }

    // Every @nestjs/* package on the same major as @nestjs/core.
    const nestCore = Yarn.dependency({
      workspace: root,
      ident: '@nestjs/core',
    });
    if (nestCore) {
      for (const dependency of Yarn.dependencies({ workspace: root })) {
        if (
          dependency.ident.startsWith('@nestjs/') &&
          !NEST_EXEMPT.has(dependency.ident) &&
          major(dependency.range) !== major(nestCore.range)
        ) {
          dependency.error(
            `${dependency.ident} must stay on NestJS major ${major(nestCore.range)} (found ${dependency.range})`,
          );
        }
      }
    }

    // Expo SDK packages on the same SDK line as expo.
    const expo = Yarn.dependency({ workspace: root, ident: 'expo' });
    if (expo) {
      for (const dependency of Yarn.dependencies({ workspace: root })) {
        if (
          isExpoSdkPackage(dependency.ident) &&
          major(dependency.range) !== major(expo.range)
        ) {
          dependency.error(
            `${dependency.ident} must stay on Expo SDK ${major(expo.range)} (found ${dependency.range})`,
          );
        }
      }
    }
  },
};
