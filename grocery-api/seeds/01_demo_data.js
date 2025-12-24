/**
 * Seed file for Grocery API demo data
 * Creates demo users, suppliers, categories, and products
 */

exports.seed = async function(knex) {
  // Clear existing data (in reverse order of dependencies)
  await knex('cart_items').del();
  await knex('order_items').del();
  await knex('orders').del();
  await knex('products').del();
  await knex('supplier_staff').del();
  await knex('suppliers').del();
  await knex('categories').del();
  await knex('user_addresses').del();
  await knex('users').del();

  // Insert Users
  const users = await knex('users').insert([
    {
      id: 1,
      email: 'admin@grocery.com',
      password_hash: '$2b$10$rZ5YhHqvF5YhHqvF5YhHqeKGZE8qGZE8qGZE8qGZE8qGZE8qGZE8q', // password123
      first_name: 'Admin',
      last_name: 'User',
      phone: '0400000001',
      role: 'admin',
      is_active: true,
      email_verified: true
    },
    {
      id: 2,
      email: 'supplier1@grocery.com',
      password_hash: '$2b$10$rZ5YhHqvF5YhHqvF5YhHqeKGZE8qGZE8qGZE8qGZE8qGZE8qGZE8q',
      first_name: 'Fresh',
      last_name: 'Market',
      phone: '0400000002',
      role: 'supplier',
      is_active: true,
      email_verified: true
    },
    {
      id: 3,
      email: 'supplier2@grocery.com',
      password_hash: '$2b$10$rZ5YhHqvF5YhHqvF5YhHqeKGZE8qGZE8qGZE8qGZE8qGZE8qGZE8q',
      first_name: 'Daily',
      last_name: 'Groceries',
      phone: '0400000003',
      role: 'supplier',
      is_active: true,
      email_verified: true
    },
    {
      id: 4,
      email: 'customer1@grocery.com',
      password_hash: '$2b$10$rZ5YhHqvF5YhHqvF5YhHqeKGZE8qGZE8qGZE8qGZE8qGZE8qGZE8q',
      first_name: 'John',
      last_name: 'Customer',
      phone: '0400000004',
      role: 'customer',
      is_active: true,
      email_verified: true
    },
    {
      id: 5,
      email: 'driver1@grocery.com',
      password_hash: '$2b$10$rZ5YhHqvF5YhHqvF5YhHqeKGZE8qGZE8qGZE8qGZE8qGZE8qGZE8q',
      first_name: 'Mike',
      last_name: 'Driver',
      phone: '0400000005',
      role: 'driver',
      is_active: true,
      email_verified: true
    }
  ]).returning('id');

  // Insert User Addresses
  await knex('user_addresses').insert([
    {
      user_id: 4,
      address_line1: '123 Main Street',
      city: 'Sydney',
      state: 'NSW',
      postal_code: '2000',
      country: 'Australia',
      is_default: true
    }
  ]);

  // Insert Categories
  const categories = await knex('categories').insert([
    { id: 1, name: 'Fruits & Vegetables', description: 'Fresh produce', is_active: true },
    { id: 2, name: 'Dairy & Eggs', description: 'Milk, cheese, eggs', is_active: true },
    { id: 3, name: 'Meat & Seafood', description: 'Fresh meat and seafood', is_active: true },
    { id: 4, name: 'Bakery', description: 'Fresh bread and pastries', is_active: true },
    { id: 5, name: 'Pantry Staples', description: 'Rice, pasta, canned goods', is_active: true },
    { id: 6, name: 'Beverages', description: 'Drinks and juices', is_active: true },
    { id: 7, name: 'Snacks', description: 'Chips, cookies, candy', is_active: true },
    { id: 8, name: 'Frozen Foods', description: 'Frozen meals and ingredients', is_active: true }
  ]).returning('id');

  // Insert Suppliers
  const suppliers = await knex('suppliers').insert([
    {
      id: 1,
      business_name: 'Fresh Market',
      description: 'Your local source for fresh fruits and vegetables',
      primary_admin_user_id: 2,
      is_active: true
    },
    {
      id: 2,
      business_name: 'Daily Groceries',
      description: 'Everything you need for daily cooking',
      primary_admin_user_id: 3,
      is_active: true
    }
  ]).returning('id');

  // Insert Products for Fresh Market (Supplier 1)
  await knex('products').insert([
    {
      supplier_id: 1,
      category_id: 1,
      name: 'Organic Apples',
      description: 'Fresh organic red apples',
      price: 4.99,
      unit: 'kg',
      stock_quantity: 100,
      is_active: true
    },
    {
      supplier_id: 1,
      category_id: 1,
      name: 'Bananas',
      description: 'Ripe yellow bananas',
      price: 3.49,
      unit: 'kg',
      stock_quantity: 150,
      is_active: true
    },
    {
      supplier_id: 1,
      category_id: 1,
      name: 'Tomatoes',
      description: 'Fresh red tomatoes',
      price: 5.99,
      unit: 'kg',
      stock_quantity: 80,
      is_active: true
    },
    {
      supplier_id: 1,
      category_id: 1,
      name: 'Lettuce',
      description: 'Crisp green lettuce',
      price: 2.99,
      unit: 'head',
      stock_quantity: 50,
      is_active: true
    },
    {
      supplier_id: 1,
      category_id: 1,
      name: 'Carrots',
      description: 'Fresh orange carrots',
      price: 3.99,
      unit: 'kg',
      stock_quantity: 120,
      is_active: true
    },
    {
      supplier_id: 1,
      category_id: 1,
      name: 'Potatoes',
      description: 'Versatile white potatoes',
      price: 2.49,
      unit: 'kg',
      stock_quantity: 200,
      is_active: true
    },
    {
      supplier_id: 1,
      category_id: 1,
      name: 'Onions',
      description: 'Brown cooking onions',
      price: 2.99,
      unit: 'kg',
      stock_quantity: 150,
      is_active: true
    },
    {
      supplier_id: 1,
      category_id: 1,
      name: 'Broccoli',
      description: 'Fresh green broccoli',
      price: 4.49,
      unit: 'head',
      stock_quantity: 60,
      is_active: true
    }
  ]);

  // Insert Products for Daily Groceries (Supplier 2)
  await knex('products').insert([
    {
      supplier_id: 2,
      category_id: 2,
      name: 'Whole Milk',
      description: 'Fresh full cream milk',
      price: 3.99,
      unit: '2L',
      stock_quantity: 100,
      is_active: true
    },
    {
      supplier_id: 2,
      category_id: 2,
      name: 'Cheddar Cheese',
      description: 'Aged cheddar cheese block',
      price: 8.99,
      unit: '500g',
      stock_quantity: 50,
      is_active: true
    },
    {
      supplier_id: 2,
      category_id: 2,
      name: 'Free Range Eggs',
      description: 'Farm fresh free range eggs',
      price: 6.99,
      unit: 'dozen',
      stock_quantity: 80,
      is_active: true
    },
    {
      supplier_id: 2,
      category_id: 2,
      name: 'Greek Yogurt',
      description: 'Creamy Greek yogurt',
      price: 5.49,
      unit: '1kg',
      stock_quantity: 60,
      is_active: true
    },
    {
      supplier_id: 2,
      category_id: 4,
      name: 'Sourdough Bread',
      description: 'Artisan sourdough loaf',
      price: 5.99,
      unit: 'loaf',
      stock_quantity: 40,
      is_active: true
    },
    {
      supplier_id: 2,
      category_id: 4,
      name: 'Croissants',
      description: 'Buttery French croissants',
      price: 7.99,
      unit: 'pack of 6',
      stock_quantity: 30,
      is_active: true
    },
    {
      supplier_id: 2,
      category_id: 5,
      name: 'Basmati Rice',
      description: 'Premium long grain rice',
      price: 12.99,
      unit: '5kg',
      stock_quantity: 100,
      is_active: true
    },
    {
      supplier_id: 2,
      category_id: 5,
      name: 'Pasta Penne',
      description: 'Italian durum wheat pasta',
      price: 3.49,
      unit: '500g',
      stock_quantity: 150,
      is_active: true
    },
    {
      supplier_id: 2,
      category_id: 6,
      name: 'Orange Juice',
      description: 'Fresh squeezed orange juice',
      price: 5.99,
      unit: '2L',
      stock_quantity: 70,
      is_active: true
    },
    {
      supplier_id: 2,
      category_id: 6,
      name: 'Sparkling Water',
      description: 'Natural sparkling mineral water',
      price: 4.49,
      unit: '1.5L',
      stock_quantity: 120,
      is_active: true
    }
  ]);

  console.log('✅ Demo data seeded successfully!');
  console.log('\n📧 Demo Accounts (password: password123):');
  console.log('   Admin: admin@grocery.com');
  console.log('   Supplier 1: supplier1@grocery.com');
  console.log('   Supplier 2: supplier2@grocery.com');
  console.log('   Customer: customer1@grocery.com');
  console.log('   Driver: driver1@grocery.com');
};
