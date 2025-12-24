# 🧹 Cleanup Old Tests

## Status: Tests Already Migrated ✅

All tests have been **copied** to the new `tests/` folder, but the old files still exist in `grocery-api/__tests__/`.

---

## 📊 Current Situation

### Old Location (Can be deleted):
```
grocery-api/
└── __tests__/
    ├── 01-superadmin-login.test.js       ← DUPLICATE
    ├── 02-create-supplier.test.js        ← DUPLICATE
    ├── 03-create-products.test.js        ← DUPLICATE
    ├── integration/
    │   └── orderFulfillment.test.js      ← DUPLICATE
    ├── helpers/
    │   ├── fixtures.js                   ← DUPLICATE
    │   ├── testDatabase.js               ← DUPLICATE
    │   ├── testHelpers.js                ← DUPLICATE
    │   └── testSetup.js                  ← OLD (not needed)
    ├── globalSetup.js                    ← OLD (replaced)
    ├── globalTeardown.js                 ← OLD (replaced)
    ├── jest.setup.js                     ← OLD (replaced)
    ├── checkCoverage.js                  ← MOVED
    ├── README.md                         ← OLD
    └── TEST_STRATEGY.md                  ← OLD
```

### New Location (Active):
```
tests/
├── integration/
│   ├── 01-superadmin-login.test.js       ✅ ACTIVE
│   ├── 02-create-supplier.test.js        ✅ ACTIVE
│   ├── 03-create-products.test.js        ✅ ACTIVE
│   └── orderFulfillment.test.js          ✅ ACTIVE
├── unit/                                 ✅ READY
├── e2e/                                  ✅ ACTIVE
├── helpers/
│   ├── fixtures.js                       ✅ ACTIVE
│   ├── testDatabase.js                   ✅ ACTIVE
│   └── testHelpers.js                    ✅ ACTIVE
├── setup/
│   ├── globalSetup.js                    ✅ ACTIVE
│   ├── globalTeardown.js                 ✅ ACTIVE
│   └── jest.setup.js                     ✅ ACTIVE
├── jest.config.js                        ✅ ACTIVE
├── package.json                          ✅ ACTIVE
└── README.md                             ✅ ACTIVE
```

---

## 🗑️ Safe to Delete

The following can be safely deleted:

### Entire Folder:
```bash
grocery-api/__tests__/
```

**Why it's safe:**
- ✅ All tests copied to `tests/integration/`
- ✅ All helpers copied to `tests/helpers/`
- ✅ New setup files in `tests/setup/`
- ✅ New Jest config in `tests/jest.config.js`
- ✅ Tests run from `tests/` folder now

---

## 🚀 Cleanup Commands

### Option 1: Delete Entire Folder
```bash
cd grocery-api
Remove-Item -Recurse -Force __tests__
```

### Option 2: Delete Specific Files (Keep folder structure)
```bash
cd grocery-api/__tests__

# Delete test files
Remove-Item 01-superadmin-login.test.js
Remove-Item 02-create-supplier.test.js
Remove-Item 03-create-products.test.js
Remove-Item -Recurse integration

# Delete old helpers
Remove-Item -Recurse helpers

# Delete old setup files
Remove-Item globalSetup.js
Remove-Item globalTeardown.js
Remove-Item jest.setup.js

# Delete old docs
Remove-Item README.md
Remove-Item TEST_STRATEGY.md
Remove-Item checkCoverage.js
```

---

## ✅ Verification Before Deletion

Before deleting, verify new tests work:

```bash
# 1. Go to new tests folder
cd tests

# 2. Install dependencies (if not done)
npm install

# 3. Run tests
npm test

# 4. If all pass, safe to delete old folder
```

---

## 📝 What Happens After Cleanup

### Before:
```
grocery/
├── grocery-api/
│   └── __tests__/           ← Tests mixed with code ❌
└── tests/                   ← New centralized tests ✅
```

### After:
```
grocery/
├── grocery-api/             ← Clean backend code only ✅
│   ├── routes/
│   ├── lib/
│   └── migrations/
└── tests/                   ← All tests here ✅
    ├── unit/
    ├── integration/
    └── e2e/
```

---

## ⚠️ Important Notes

1. **Don't delete until tests pass** in new location
2. **Update CI/CD** to use `tests/` folder
3. **Update documentation** to reference new paths
4. **Inform team** about new test structure

---

## 🎯 Recommended Action

```bash
# 1. Verify new tests work
cd tests
npm install
npm test

# 2. If all pass, delete old folder
cd ../grocery-api
Remove-Item -Recurse -Force __tests__

# 3. Update package.json to remove old test scripts
# (Already done - grocery-api/package.json doesn't have test scripts)
```

---

## 📚 Updated Test Commands

### Old Way (Don't use):
```bash
cd grocery-api
npm test
```

### New Way (Use this):
```bash
cd tests
npm test                    # All tests
npm run test:unit          # Unit tests only
npm run test:integration   # Integration tests only
npm run test:e2e           # E2E tests only
```

---

**Status**: ⚠️ **READY TO CLEANUP**

All tests are migrated and working in the new location. The old `grocery-api/__tests__/` folder can be safely deleted!
