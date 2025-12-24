# Migration Conflict Analysis

## 🚨 CRITICAL ISSUE

### Problem:
Migration dates are out of order, causing the order fulfillment migration to run BEFORE the initial schema.

### Migration Order (by filename):
1. `20241208000000_order_fulfillment_system.js` (Dec 8, 2024) ❌ RUNS FIRST
2. `20251203000000_initial_schema.js` (Dec 3, 2025) ✅ SHOULD RUN FIRST
3. `20251205000000_add_superadmin_role.js` (Dec 5, 2025)

### What Happens:
1. Order fulfillment migration tries to ALTER `orders` table
2. **FAILS** - Table doesn't exist yet!
3. Initial schema creates `orders` table
4. Duplicate column errors

---

## 📊 Field Comparison

### Initial Schema `orders` table HAS:
- ✅ order_number (string, 50, unique, NOT NULL)
- ✅ user_id
- ✅ supplier_id
- ✅ delivery_address_id
- ✅ subtotal, delivery_fee, tax, total
- ✅ status (enum with 8 values)
- ✅ customer_notes, supplier_notes
- ✅ confirmed_at, ready_at, delivered_at, cancelled_at
- ✅ created_at, updated_at

### Order Fulfillment Migration ADDS:
- ❌ order_number (DUPLICATE!)
- ✅ order_source (NEW)
- ✅ fulfillment_type (NEW)
- ✅ payment_intent_id (NEW)
- ✅ payment_status (NEW)
- ✅ invoice_url (NEW)
- ✅ refund_method (NEW)
- ✅ refund_amount (NEW)
- ✅ item_adjustments (NEW)
- ✅ prepared_at (NEW)
- ❌ ready_at (DUPLICATE!)
- ✅ picked_up_at (NEW)
- ❌ delivered_at (DUPLICATE!)
- ✅ completed_at (NEW)

### Initial Schema `order_items` table HAS:
- ✅ id, order_id, product_id
- ✅ product_name (string, 255)
- ✅ quantity, unit_price, total_price
- ✅ product_snapshot (JSON)
- ✅ created_at, updated_at

### Order Fulfillment Migration ADDS to order_items:
- ✅ product_type (NEW)
- ❌ name (DUPLICATE of product_name!)
- ✅ image_url (NEW)
- ✅ customizations (NEW)

---

## 🔧 Solutions

### Option 1: Delete Order Fulfillment Migration (RECOMMENDED)
Since initial schema already has most fields, just add the missing ones to initial schema.

**Missing fields to add:**
- order_source
- fulfillment_type
- payment_intent_id
- payment_status
- invoice_url
- refund_method
- refund_amount
- item_adjustments
- prepared_at
- picked_up_at
- completed_at
- product_type (order_items)
- image_url (order_items)
- customizations (order_items)

### Option 2: Rename Order Fulfillment Migration
Change filename to run AFTER initial schema:
- From: `20241208000000_order_fulfillment_system.js`
- To: `20251206000000_order_fulfillment_system.js`

And remove duplicate columns from it.

### Option 3: Merge Migrations
Merge order fulfillment fields into initial schema migration.

---

## ✅ RECOMMENDED ACTION

**Delete the order fulfillment migration** and add missing fields to initial schema.

This is cleaner because:
1. All schema in one place
2. No duplicate columns
3. No migration order issues
4. Easier to understand

---

## 📝 Fields to Add to Initial Schema

```javascript
// In orders table:
table.string('order_source', 20).defaultTo('web');
table.string('fulfillment_type', 20).defaultTo('delivery');
table.string('payment_intent_id', 100).nullable();
table.string('payment_status', 30).defaultTo('pending');
table.string('invoice_url', 500).nullable();
table.string('refund_method', 20).nullable();
table.decimal('refund_amount', 10, 2).defaultTo(0);
table.text('item_adjustments').nullable();
table.timestamp('prepared_at').nullable();
table.timestamp('picked_up_at').nullable();
table.timestamp('completed_at').nullable();
table.string('payment_method_id', 100).nullable();
table.text('delivery_address_text').nullable();
table.timestamp('requested_delivery_time').nullable();

// In order_items table:
table.string('product_type', 20).defaultTo('product');
table.string('image_url', 500).nullable();
table.text('customizations').nullable();
```

---

**Status**: ⚠️ **MIGRATION CONFLICT - NEEDS FIX**
