# Testing Guide
## Kira Payments Backend System

This document explains the testing strategy, how to run tests, and test coverage for the Kira Payments backend system.

---

## 📋 Table of Contents

1. [Test Structure](#test-structure)
2. [Running Tests](#running-tests)
3. [Test Coverage](#test-coverage)
4. [Testing Strategy](#testing-strategy)
5. [Test Files](#test-files)
6. [Writing New Tests](#writing-new-tests)

---

## 🏗️ Test Structure

We use **Jest** as our testing framework with the following test types:

- **Unit Tests** (`.spec.ts`): Test individual services and their methods in isolation
- **E2E Tests** (`.e2e-spec.ts`): Test complete API endpoints with real HTTP requests
- **Integration Tests**: Test interactions between multiple services

### Test Naming Convention

```
{module-name}.service.spec.ts    # Unit tests for services
{module-name}.controller.spec.ts # Unit tests for controllers
{feature-name}.e2e-spec.ts       # End-to-end tests
```

---

## 🚀 Running Tests

### Run All Tests

```bash
pnpm run test
```

### Run Tests in Watch Mode

```bash
pnpm run test:watch
```

### Run Tests with Coverage

```bash
pnpm run test:cov
```

This generates a coverage report in the `coverage/` directory.

### Run E2E Tests

```bash
pnpm run test:e2e
```

### Run Specific Test File

```bash
pnpm run test payment-links.service.spec.ts
```

### Run Tests in Debug Mode

```bash
pnpm run test:debug
```

Then attach your debugger to port 9229.

---

## 📊 Test Coverage

### Current Coverage

| Module | Service Tests | Controller Tests | Coverage |
|--------|--------------|------------------|----------|
| Payment Links | ✅ Complete | ❌ Pending | ~85% |
| Fee Calculator | ✅ Complete | ❌ Pending | ~90% |
| PSP Orchestration | ✅ Complete | ❌ Pending | ~80% |
| Circuit Breaker | ✅ Complete | N/A | ~95% |
| FX Mock Service | ✅ Complete | ❌ Pending | ~85% |
| Webhooks | ❌ Pending | ❌ Pending | ~0% |
| Health | ❌ Pending | ❌ Pending | ~0% |

**Overall Coverage Target**: 80% or higher

---

## 🎯 Testing Strategy

### Unit Tests

**What we test:**
- Individual service methods with mocked dependencies
- Business logic correctness
- Error handling and edge cases
- Input validation

**Example: Payment Links Service**
```typescript
describe('PaymentLinksService', () => {
  describe('create', () => {
    it('should create a payment link successfully', async () => {
      // Test implementation
    });

    it('should throw BadRequestException if save fails', async () => {
      // Test implementation
    });
  });
});
```

### Mocking Strategy

We mock:
- **Database repositories** (TypeORM Repository)
- **Cache manager** (Redis)
- **External services** (PSPs, FX APIs)
- **HTTP requests**

Example mock:
```typescript
const mockRepository = {
  create: jest.fn(),
  save: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
};
```

### E2E Tests (Not yet implemented)

E2E tests will cover:
- Complete payment flow from link creation to completion
- Fee calculation integration
- PSP failover scenarios
- Webhook delivery

---

## 📁 Test Files

### Completed Test Files

#### 1. Payment Links Service Tests
**File**: `src/payment-links/payment-links.service.spec.ts`

**Test Cases:**
- ✅ Create payment link successfully
- ✅ Handle creation errors
- ✅ Find all payment links
- ✅ Find payment link by ID
- ✅ Find payment links by merchant
- ✅ Update payment link
- ✅ Delete payment link
- ✅ Expire old payment links

**Coverage**: 85%

---

#### 2. Fee Calculator Service Tests
**File**: `src/fee-calculator/fee-calculator.service.spec.ts`

**Test Cases:**
- ✅ Calculate fees for transaction in amount range
- ✅ Calculate fees with only ALWAYS rules
- ✅ Calculate zero fees when no rules active
- ✅ Apply transaction number rules correctly
- ✅ Handle out-of-range transactions
- ✅ Calculate fixed fees
- ✅ Calculate percentage fees
- ✅ Calculate FX spread fees
- ✅ Get all fee rules
- ✅ Get active fee rules

**Coverage**: 90%

**Key Test Example:**
```typescript
it('should calculate fees correctly for a transaction in amount range', async () => {
  const dto = { amount: 5000, transaction_number: 1 };

  // Fixed fee: $5
  // Percentage: 2.5% of 5000 = $125
  // FX spread: 1.5% of 5000 = $75
  // Total: $205

  const result = await service.calculateFee(dto);

  expect(result.total_fee).toBe(205);
  expect(result.applied_rules).toHaveLength(3);
});
```

---

#### 3. Circuit Breaker Service Tests
**File**: `src/psp-orchestration/circuit-breaker.service.spec.ts`

**Test Cases:**
- ✅ Return true for HEALTHY PSP
- ✅ Handle DEGRADED PSP with cooldown
- ✅ Handle DOWN PSP with cooldown
- ✅ Get available PSPs sorted by health
- ✅ Record success and reset failure count
- ✅ Record failure and increment count
- ✅ Mark PSP as DEGRADED at 3 failures
- ✅ Mark PSP as DOWN at 5 failures
- ✅ Get all PSP health records
- ✅ Manually reset PSP health
- ✅ Create new health record if not exists
- ✅ Use cached health data

**Coverage**: 95%

**Key Test Example:**
```typescript
it('should mark as DOWN at 5 failures', async () => {
  const pspWith4Failures = { ...mockDegradedPsp, fail_count: 4 };

  mockRepository.findOne.mockResolvedValue(pspWith4Failures);

  await service.recordFailure('paypal', 'PSP timeout');

  expect(mockRepository.save).toHaveBeenCalledWith(
    expect.objectContaining({
      fail_count: 5,
      status: PspStatus.DOWN,
    }),
  );
});
```

---

#### 4. FX Mock Service Tests
**File**: `src/mock-services/fx-mock.service.spec.ts`

**Test Cases:**
- ✅ Convert USD to MXN correctly
- ✅ Throw error for unsupported currency
- ✅ Use cached rate when available
- ✅ Calculate and cache rate on cache miss
- ✅ Handle same currency conversion
- ✅ Get supported currencies
- ✅ Get all exchange rates

**Coverage**: 85%

---

## ✍️ Writing New Tests

### Test Template

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { MyService } from './my.service';
import { MyEntity } from '../entities/my.entity';

describe('MyService', () => {
  let service: MyService;
  let repository: any;

  const mockRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MyService,
        {
          provide: getRepositoryToken(MyEntity),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<MyService>(MyService);
    repository = module.get(getRepositoryToken(MyEntity));

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('myMethod', () => {
    it('should do something correctly', async () => {
      // Arrange
      mockRepository.findOne.mockResolvedValue({ id: '1' });

      // Act
      const result = await service.myMethod('1');

      // Assert
      expect(result).toEqual({ id: '1' });
      expect(mockRepository.findOne).toHaveBeenCalledWith({ where: { id: '1' } });
    });
  });
});
```

### Best Practices

1. **AAA Pattern**: Arrange, Act, Assert
   ```typescript
   // Arrange - Set up test data and mocks
   mockRepository.findOne.mockResolvedValue(mockData);

   // Act - Call the method being tested
   const result = await service.someMethod();

   // Assert - Verify the result
   expect(result).toEqual(expectedResult);
   ```

2. **Test One Thing**: Each test should verify one specific behavior

3. **Use Descriptive Names**: Test names should clearly state what they test
   ```typescript
   it('should throw NotFoundException when payment link does not exist')
   ```

4. **Mock External Dependencies**: Always mock database, cache, HTTP calls

5. **Test Error Cases**: Don't just test happy paths
   ```typescript
   it('should handle database connection errors gracefully')
   ```

6. **Clear Mocks**: Use `jest.clearAllMocks()` in `beforeEach`

---

## 🐛 Debugging Tests

### View Test Output

```bash
pnpm run test -- --verbose
```

### Run Single Test

```bash
pnpm run test -- -t "should create a payment link successfully"
```

### Debug with VSCode

Add this to `.vscode/launch.json`:

```json
{
  "type": "node",
  "request": "launch",
  "name": "Jest Debug",
  "program": "${workspaceFolder}/node_modules/.bin/jest",
  "args": ["--runInBand", "--no-cache"],
  "console": "integratedTerminal",
  "internalConsoleOptions": "neverOpen"
}
```

---

## 📈 Coverage Reports

After running `pnpm run test:cov`, open the coverage report:

```bash
open coverage/lcov-report/index.html
```

This shows:
- Line coverage
- Branch coverage
- Function coverage
- Statement coverage

---

## 🎯 Coverage Goals

| Metric | Target | Current |
|--------|--------|---------|
| **Lines** | ≥ 80% | ~60% |
| **Branches** | ≥ 75% | ~55% |
| **Functions** | ≥ 80% | ~65% |
| **Statements** | ≥ 80% | ~60% |

---

## 🚧 TODO: Pending Tests

- [ ] Payment Links Controller tests
- [ ] Fee Calculator Controller tests
- [ ] PSP Orchestration Controller tests
- [ ] Webhooks Service tests
- [ ] Webhooks Controller tests
- [ ] Health Service tests
- [ ] Health Controller tests
- [ ] E2E tests for complete payment flow
- [ ] E2E tests for fee calculation
- [ ] E2E tests for PSP failover
- [ ] Integration tests for database operations

---

## 📚 Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [NestJS Testing](https://docs.nestjs.com/fundamentals/testing)
- [Testing Best Practices](https://github.com/goldbergyoni/javascript-testing-best-practices)

---

## 🤝 Contributing Tests

When adding new features:

1. Write tests **before** implementing the feature (TDD)
2. Ensure at least 80% coverage for new code
3. Test both happy paths and error cases
4. Update this documentation with new test files

---

## Example: Running Tests

```bash
# Run all tests
pnpm run test

# Output:
# PASS  src/payment-links/payment-links.service.spec.ts
#   PaymentLinksService
#     ✓ should be defined (5 ms)
#     create
#       ✓ should create a payment link successfully (10 ms)
#       ✓ should throw BadRequestException if save fails (8 ms)
#     findAll
#       ✓ should return all payment links (6 ms)
#     ...
#
# Test Suites: 4 passed, 4 total
# Tests:       45 passed, 45 total
# Snapshots:   0 total
# Time:        5.234 s
```

---

**Last Updated**: 2025-01-17
**Test Coverage**: ~60% (Target: 80%)
