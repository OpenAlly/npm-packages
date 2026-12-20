# @openally/result

## 3.1.1

### Patch Changes

- [#360](https://github.com/OpenAlly/npm-packages/pull/360) [`d89cd03`](https://github.com/OpenAlly/npm-packages/commit/d89cd0300c930a88f9069e9d39054979138fe166) Thanks [@fraxken](https://github.com/fraxken)! - Defer formatting Err stack traces until read, preallocate successful result arrays in combine and combineWithAllErrors, and stop collecting success values after the first error.

## 3.1.0

### Minor Changes

- [#307](https://github.com/OpenAlly/npm-packages/pull/307) [`3227a4f`](https://github.com/OpenAlly/npm-packages/commit/3227a4f88953f93598cdc104b9192c57d84b336a) Thanks [@fraxken](https://github.com/fraxken)! - Introduce Option.from to collapse value to either Some(value) or None for undefined and null primitive.

## 3.0.0

### Major Changes

- [#304](https://github.com/OpenAlly/npm-packages/pull/304) [`f9e607f`](https://github.com/OpenAlly/npm-packages/commit/f9e607fc3465a75775a953b0ff86172d60e7cf1c) Thanks [@fraxken](https://github.com/fraxken)! - Drop CJS support and migrate to ESM

- [#298](https://github.com/OpenAlly/npm-packages/pull/298) [`ca75a16`](https://github.com/OpenAlly/npm-packages/commit/ca75a16c8c4be069fa71d1f2c23623e840aae4ab) Thanks [@fraxken](https://github.com/fraxken)! - Implement missing Ok and Err APIs with few new useful helpers

## 2.0.0

### Major Changes

- [#275](https://github.com/OpenAlly/npm-packages/pull/275) [`b9d4034`](https://github.com/OpenAlly/npm-packages/commit/b9d4034a552aec388ac33fb59c84e28a18d01992) Thanks [@fraxken](https://github.com/fraxken)! - Remove non-erasable namespace syntax to be able to use native Node.js type striping
