const express = require('express');
const fs = require('fs');
const path = require('path');
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 4000;
const DATA_FILE = path.join(__dirname, 'data', 'tasks.json');

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Ensure data directory and file exist
if (!fs.existsSync(path.dirname(DATA_FILE))) {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
}

if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([]));
}

// Helper functions to read/write tasks
const readTasks = () => {
    try {
        const data = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error('Error reading tasks:', error);
        return [];
    }
};

const writeTasks = (tasks) => {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2));
        return true;
    } catch (error) {
        console.error('Error writing tasks:', error);
        return false;
    }
};

// API Routes

// Get all tasks
app.get('/api/tasks', (req, res) => {
    const tasks = readTasks();
    res.json(tasks);
});

// Get task by ID
app.get('/api/tasks/:id', (req, res) => {
    const tasks = readTasks();
    const task = tasks.find(t => t.id === parseInt(req.params.id));
    
    if (!task) {
        return res.status(404).json({ error: 'Task not found' });
    }
    
    res.json(task);
});

// Create a new task
app.post('/api/tasks', (req, res) => {
    const { text } = req.body;
    
    if (!text || text.trim() === '') {
        return res.status(400).json({ error: 'Task text is required' });
    }
    
    const tasks = readTasks();
    const newTask = {
        id: tasks.length > 0 ? Math.max(...tasks.map(t => t.id)) + 1 : 1,
        text: text.trim(),
        completed: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    tasks.push(newTask);
    
    if (writeTasks(tasks)) {
        res.status(201).json(newTask);
    } else {
        res.status(500).json({ error: 'Failed to save task' });
    }
});

// Update a task
app.put('/api/tasks/:id', (req, res) => {
    const { text, completed } = req.body;
    const tasks = readTasks();
    const taskIndex = tasks.findIndex(t => t.id === parseInt(req.params.id));
    
    if (taskIndex === -1) {
        return res.status(404).json({ error: 'Task not found' });
    }
    
    // Update task properties
    if (text !== undefined) {
        tasks[taskIndex].text = text.trim();
    }
    
    if (completed !== undefined) {
        tasks[taskIndex].completed = completed;
    }
    
    tasks[taskIndex].updatedAt = new Date().toISOString();
    
    if (writeTasks(tasks)) {
        res.json(tasks[taskIndex]);
    } else {
        res.status(500).json({ error: 'Failed to update task' });
    }
});

// Delete a task
app.delete('/api/tasks/:id', (req, res) => {
    const tasks = readTasks();
    const taskIndex = tasks.findIndex(t => t.id === parseInt(req.params.id));
    
    if (taskIndex === -1) {
        return res.status(404).json({ error: 'Task not found' });
    }
    
    const deletedTask = tasks.splice(taskIndex, 1)[0];
    
    if (writeTasks(tasks)) {
        res.json({ message: 'Task deleted successfully', task: deletedTask });
    } else {
        res.status(500).json({ error: 'Failed to delete task' });
    }
});

// Delete all completed tasks
app.delete('/api/tasks', (req, res) => {
    const tasks = readTasks();
    const initialLength = tasks.length;
    
    const filteredTasks = tasks.filter(task => !task.completed);
    
    if (writeTasks(filteredTasks)) {
        const deletedCount = initialLength - filteredTasks.length;
        res.json({ 
            message: `${deletedCount} completed tasks deleted successfully`,
            deletedCount 
        });
    } else {
        res.status(500).json({ error: 'Failed to delete completed tasks' });
    }
});

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
const server = app.listen(PORT, () => {
    console.log(`To-Do App server running on http://localhost:${PORT}`);
});

// Handle server errors
server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
        console.error(`Port ${PORT} is already in use. Please close the other application or use a different port.`);
        console.error(`You can set a different port by setting the PORT environment variable.`);
        process.exit(1);
    } else {
        console.error('Server error:', error);
        process.exit(1);
    }
});