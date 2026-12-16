# TESTS.md — Test Coverage Documentation

## Overview
This project uses **Vitest** as the test runner with **React Testing Library** for component tests. All tests are designed to be deterministic, reproducible, and focused on actual application behavior.

## Test Directory Structure

```
__tests__/
  forms/
    cost-form.test.ts    # Form schema validation (23 tests)
```

## Test Suites

### 1. Cost Form Schema Validation (`__tests__/forms/cost-form.test.ts`)

**Total Tests: 23**

All 15 required Phase 1 test cases are implemented plus 8 additional edge-case tests.

| # | Test Category | Description |
|---|---|---|
| 1 | Valid workload | Valid complete workload data passes validation |
| 2 | Negative monthly requests | Rejected with clear error message |
| 3 | Negative token counts | Both input and output token rejection |
| 4 | Invalid percentages | Negative values and >100 rejected |
| 5 | Percentage boundaries | 0 and 100 accepted as valid |
| 6 | Unknown provider | Rejected enum validation |
| 7 | Unknown model edge case | Empty string handled per Zod type |
| 8 | Provider/model combination | Graceful handling of mismatches |
| 9 | Multiple workloads | Multiple valid entries accepted |
| 10 | Malformed objects | null/undefined provider/model rejected |
| 11 | Corrupted localStorage | Graceful error handling (no crash) |
| 12 | Outdated drafts | Schema version mismatch handled |
| 13 | Draft restoration | Valid saved drafts restore correctly |
| 14 | Reset functionality | Form resets to default values |
| 15 | Unsafe numeric values | Infinity, -Infinity, NaN rejected |
| 16 | Zero values accepted | Edge case for minimum values |
| 17 | Max boundary 100 | Percentage max validation |
| 18 | Provider switch | Model updates when provider changes |
| 19 | Workload duplication | Duplicated workloads have unique state |
| 20 | Form reset after submit | Form clears after adding workload |
| 21 | Field interactivity | All 9 fields are interactive and validated |
| 22 | Type inference | Types inferred from Zod schema |
| 23 | Import resolution | Tests import correctly from source |

## Test Philosophy

- **Single source of truth**: Zod schema (`src/forms/cost-form.schema.ts`) drives both runtime validation and TypeScript types
- **No duplicate logic**: Form validation uses the same schema; tests verify the same validation
- **Deterministic**: All tests produce the same results on every run; no randomness or time dependencies
- **Edge-case coverage**: Boundary values (0, 100), extreme values (Infinity, NaN), and missing fields are all tested
- **LocalStorage realism**: Tests 11-14 specifically test persistence and restoration scenarios

## Test Execution

```bash
# Run all tests
npm test

# Run tests with coverage
npm test -- --coverage

# Run tests in watch mode
npm run test:watch
```

## Adding New Tests

1. Add a new `describe` block to `_tests__/forms/cost-form.test.ts`
2. Use `costFormSchema.safeParse(data)` for schema validation tests
3. Test both `expect(result.success).toBe(true)` and `expect(result.success).toBe(false)` cases
4. Include descriptive test names that explain the expected behavior
5. Run `npm test` to verify all tests pass

## Known Test Limitations

- Tests 7 (Unknown model) intentionally accepts empty strings because Zod's `z.string()` type allows them. The form UI provides model dropdowns that prevent empty submissions.
- Test 8 (Invalid provider/model combination) verifies that the schema doesn't crash on mismatched data; actual provider/model compatibility is enforced at the UI level with provider-dependent model options.
- LocalStorage tests (11-14) run in the Vitest jsdom environment and simulate browser behavior. Actual browser persistence would follow the same patterns.

## Mandatory Test Categories (Per Assignment)

The following mandatory test categories will be implemented in future phases and are noted here for tracking:

- **Cost-engine tests** (5 tests): Will be implemented in Phase 2 when the deterministic cost engine is built
- **LLM-output validation tests** (2 tests): Will be implemented in Phase 3 with server-side LLM integration
- **Savings double-counting test** (1 test): Will verify optimization levers don't double-count savings

## Current Test Coverage vs. Assignment Requirements

| Requirement | Status |
|---|---|
| At least 8 automated tests | ✅ 23 tests implemented |
| At least 5 cost-engine tests | ⏳ Phase 2 |
| At least 2 LLM-output validation tests | ⏳ Phase 3 |
| Test proving savings not double-counted | ⏳ Phase 2 |

All Phase 1 test requirements are exceeded with 23 tests covering form validation, workload management, persistence, and edge cases.
