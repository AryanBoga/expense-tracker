/* 
Create package.json file with this content:
{
  "name": "expense-tracker",
  "version": "1.0.0",
  "description": "A full-stack expense tracking application",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "cors": "^2.8.5",
    "body-parser": "^1.20.2",
    "uuid": "^9.0.0"
  },
  "devDependencies": {
    "nodemon": "^3.0.1"
  }
}
*/

// server.js
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const { v4: uuidv4 } = require('uuid');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory data store (in production, use a database)
let expenses = [
  {
    id: uuidv4(),
    description: 'Groceries',
    amount: 85.50,
    category: 'Food',
    type: 'expense',
    date: '2025-01-15',
    createdAt: new Date().toISOString()
  },
  {
    id: uuidv4(),
    description: 'Salary',
    amount: 3000,
    category: 'Income',
    type: 'income',
    date: '2025-01-01',
    createdAt: new Date().toISOString()
  },
  {
    id: uuidv4(),
    description: 'Coffee',
    amount: 4.50,
    category: 'Food',
    type: 'expense',
    date: '2025-01-14',
    createdAt: new Date().toISOString()
  }
];

// Routes

// Get all expenses with optional filtering and sorting
app.get('/api/expenses', (req, res) => {
  try {
    let filteredExpenses = [...expenses];
    
    // Filter by type
    if (req.query.type && req.query.type !== 'all') {
      filteredExpenses = filteredExpenses.filter(exp => exp.type === req.query.type);
    }
    
    // Filter by category
    if (req.query.category) {
      filteredExpenses = filteredExpenses.filter(exp => 
        exp.category.toLowerCase().includes(req.query.category.toLowerCase())
      );
    }
    
    // Sort
    const sortBy = req.query.sortBy || 'date';
    const order = req.query.order || 'desc';
    
    filteredExpenses.sort((a, b) => {
      let aVal, bVal;
      
      switch (sortBy) {
        case 'amount':
          aVal = a.amount;
          bVal = b.amount;
          break;
        case 'description':
          aVal = a.description.toLowerCase();
          bVal = b.description.toLowerCase();
          break;
        case 'date':
        default:
          aVal = new Date(a.date);
          bVal = new Date(b.date);
          break;
      }
      
      if (order === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });
    
    res.json({
      success: true,
      data: filteredExpenses,
      count: filteredExpenses.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching expenses',
      error: error.message
    });
  }
});

// Get expense summary/statistics
app.get('/api/expenses/summary', (req, res) => {
  try {
    const income = expenses.filter(exp => exp.type === 'income')
                           .reduce((sum, exp) => sum + exp.amount, 0);
    
    const expenseTotal = expenses.filter(exp => exp.type === 'expense')
                                .reduce((sum, exp) => sum + exp.amount, 0);
    
    const balance = income - expenseTotal;
    
    // Category breakdown
    const categoryBreakdown = {};
    expenses.forEach(exp => {
      if (exp.type === 'expense') {
        categoryBreakdown[exp.category] = (categoryBreakdown[exp.category] || 0) + exp.amount;
      }
    });
    
    res.json({
      success: true,
      data: {
        totalIncome: income,
        totalExpenses: expenseTotal,
        balance: balance,
        transactionCount: expenses.length,
        categoryBreakdown: categoryBreakdown
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error calculating summary',
      error: error.message
    });
  }
});

// Get single expense by ID
app.get('/api/expenses/:id', (req, res) => {
  try {
    const expense = expenses.find(exp => exp.id === req.params.id);
    
    if (!expense) {
      return res.status(404).json({
        success: false,
        message: 'Expense not found'
      });
    }
    
    res.json({
      success: true,
      data: expense
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching expense',
      error: error.message
    });
  }
});

// Create new expense
app.post('/api/expenses', (req, res) => {
  try {
    const { description, amount, category, date } = req.body;
    
    // Validation
    if (!description || !amount || !category || !date) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: description, amount, category, date'
      });
    }
    
    if (typeof amount !== 'number' || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Amount must be a positive number'
      });
    }
    
    const newExpense = {
      id: uuidv4(),
      description: description.trim(),
      amount: parseFloat(amount),
      category: category.trim(),
      type: category.toLowerCase() === 'income' ? 'income' : 'expense',
      date: date,
      createdAt: new Date().toISOString()
    };
    
    expenses.unshift(newExpense); // Add to beginning for recent first
    
    res.status(201).json({
      success: true,
      message: 'Expense created successfully',
      data: newExpense
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error creating expense',
      error: error.message
    });
  }
});

// Update expense
app.put('/api/expenses/:id', (req, res) => {
  try {
    const expenseIndex = expenses.findIndex(exp => exp.id === req.params.id);
    
    if (expenseIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Expense not found'
      });
    }
    
    const { description, amount, category, date } = req.body;
    
    // Validation
    if (amount && (typeof amount !== 'number' || amount <= 0)) {
      return res.status(400).json({
        success: false,
        message: 'Amount must be a positive number'
      });
    }
    
    // Update expense
    const updatedExpense = {
      ...expenses[expenseIndex],
      ...(description && { description: description.trim() }),
      ...(amount && { amount: parseFloat(amount) }),
      ...(category && { 
        category: category.trim(),
        type: category.toLowerCase() === 'income' ? 'income' : 'expense'
      }),
      ...(date && { date: date }),
      updatedAt: new Date().toISOString()
    };
    
    expenses[expenseIndex] = updatedExpense;
    
    res.json({
      success: true,
      message: 'Expense updated successfully',
      data: updatedExpense
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating expense',
      error: error.message
    });
  }
});

// Delete expense
app.delete('/api/expenses/:id', (req, res) => {
  try {
    const expenseIndex = expenses.findIndex(exp => exp.id === req.params.id);
    
    if (expenseIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Expense not found'
      });
    }
    
    const deletedExpense = expenses.splice(expenseIndex, 1)[0];
    
    res.json({
      success: true,
      message: 'Expense deleted successfully',
      data: deletedExpense
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting expense',
      error: error.message
    });
  }
});

// Serve frontend
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Expense Tracker Server running on http://localhost:${PORT}`);
  console.log('📊 API endpoints available:');
  console.log('  GET    /api/expenses - Get all expenses');
  console.log('  GET    /api/expenses/summary - Get summary stats');
  console.log('  POST   /api/expenses - Create new expense');
  console.log('  PUT    /api/expenses/:id - Update expense');
  console.log('  DELETE /api/expenses/:id - Delete expense');
});

module.exports = app;