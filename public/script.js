// API service
const TaskAPI = {
    async getAllTasks() {
        const response = await fetch('/api/tasks');
        if (!response.ok) throw new Error('Failed to fetch tasks');
        return response.json();
    },

    async createTask(text) {
        const response = await fetch('/api/tasks', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ text }),
        });
        if (!response.ok) throw new Error('Failed to create task');
        return response.json();
    },

    async updateTask(id, updates) {
        const response = await fetch(`/api/tasks/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(updates),
        });
        if (!response.ok) throw new Error('Failed to update task');
        return response.json();
    },

    async deleteTask(id) {
        const response = await fetch(`/api/tasks/${id}`, {
            method: 'DELETE',
        });
        if (!response.ok) throw new Error('Failed to delete task');
        return response.json();
    },

    async clearCompletedTasks() {
        const response = await fetch('/api/tasks', {
            method: 'DELETE',
        });
        if (!response.ok) throw new Error('Failed to clear completed tasks');
        return response.json();
    }
};

// DOM elements
const taskInput = document.getElementById('task-input');
const addBtn = document.getElementById('add-btn');
const taskList = document.getElementById('task-list');
const filterBtns = document.querySelectorAll('.filter-btn');
const clearCompletedBtn = document.getElementById('clear-completed');
const taskCount = document.getElementById('task-count');
const emptyState = document.getElementById('empty-state');
const loading = document.getElementById('loading');

// Application state
let tasks = [];
let currentFilter = 'all';

// UI functions
function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error';
    errorDiv.textContent = message;
    
    const container = document.querySelector('.container');
    container.insertBefore(errorDiv, container.firstChild);
    
    setTimeout(() => {
        errorDiv.remove();
    }, 5000);
}

function renderTasks() {
    taskList.innerHTML = '';
    
    const filteredTasks = tasks.filter(task => {
        switch(currentFilter) {
            case 'active': return !task.completed;
            case 'completed': return task.completed;
            default: return true;
        }
    });
    
    if (filteredTasks.length === 0) {
        emptyState.style.display = 'block';
        taskList.style.display = 'none';
    } else {
        emptyState.style.display = 'none';
        taskList.style.display = 'block';
        
        filteredTasks.forEach(task => {
            const taskItem = document.createElement('li');
            taskItem.className = `task-item ${task.completed ? 'completed' : ''}`;
            taskItem.dataset.id = task.id;
            
            taskItem.innerHTML = `
                <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
                <span class="task-text">${escapeHtml(task.text)}</span>
                <div class="task-actions">
                    <button class="edit-btn">Edit</button>
                    <button class="delete-btn">Delete</button>
                </div>
            `;
            
            const checkbox = taskItem.querySelector('.task-checkbox');
            const deleteBtn = taskItem.querySelector('.delete-btn');
            const editBtn = taskItem.querySelector('.edit-btn');
            const taskText = taskItem.querySelector('.task-text');
            
            checkbox.addEventListener('change', () => toggleTask(task.id));
            deleteBtn.addEventListener('click', () => deleteTask(task.id));
            editBtn.addEventListener('click', () => enterEditMode(taskItem, task.id, task.text));
            
            taskList.appendChild(taskItem);
        });
    }
    
    updateStats();
}

function updateStats() {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(task => task.completed).length;
    const activeTasks = totalTasks - completedTasks;
    
    taskCount.textContent = `${activeTasks} active, ${completedTasks} completed, ${totalTasks} total`;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Task operations
async function addTask() {
    const text = taskInput.value.trim();
    
    if (text === '') {
        showError('Please enter a task!');
        return;
    }
    
    try {
        const newTask = await TaskAPI.createTask(text);
        tasks.push(newTask);
        taskInput.value = '';
        renderTasks();
    } catch (error) {
        showError('Failed to add task: ' + error.message);
    }
}

async function toggleTask(id) {
    try {
        const task = tasks.find(t => t.id === id);
        const updatedTask = await TaskAPI.updateTask(id, { completed: !task.completed });
        
        tasks = tasks.map(t => t.id === id ? updatedTask : t);
        renderTasks();
    } catch (error) {
        showError('Failed to update task: ' + error.message);
    }
}

async function deleteTask(id) {
    try {
        await TaskAPI.deleteTask(id);
        tasks = tasks.filter(t => t.id !== id);
        renderTasks();
    } catch (error) {
        showError('Failed to delete task: ' + error.message);
    }
}

// Edit functionality
function enterEditMode(taskItem, id, currentText) {
    const taskText = taskItem.querySelector('.task-text');
    const taskActions = taskItem.querySelector('.task-actions');
    
    // Create edit input
    const editInput = document.createElement('input');
    editInput.type = 'text';
    editInput.className = 'edit-input';
    editInput.value = currentText;
    
    // Create save and cancel buttons
    const saveBtn = document.createElement('button');
    saveBtn.className = 'save-btn';
    saveBtn.textContent = 'Save';
    
    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'cancel-btn';
    cancelBtn.textContent = 'Cancel';
    
    // Replace task text with input
    taskText.style.display = 'none';
    taskItem.insertBefore(editInput, taskText.nextSibling);
    
    // Replace action buttons with save/cancel
    taskActions.innerHTML = '';
    taskActions.appendChild(saveBtn);
    taskActions.appendChild(cancelBtn);
    
    // Focus and select input text
    editInput.focus();
    editInput.select();
    
    // Save handler
    const saveHandler = async () => {
        const newText = editInput.value.trim();
        
        if (newText === '') {
            showError('Task text cannot be empty!');
            editInput.focus();
            return;
        }
        
        if (newText === currentText) {
            // No changes, just cancel
            exitEditMode(taskItem, id, currentText);
            return;
        }
        
        try {
            const updatedTask = await TaskAPI.updateTask(id, { text: newText });
            tasks = tasks.map(t => t.id === id ? updatedTask : t);
            renderTasks();
        } catch (error) {
            showError('Failed to update task: ' + error.message);
        }
    };
    
    // Cancel handler
    const cancelHandler = () => {
        exitEditMode(taskItem, id, currentText);
    };
    
    saveBtn.addEventListener('click', saveHandler);
    cancelBtn.addEventListener('click', cancelHandler);
    
    // Save on Enter key
    editInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            saveHandler();
        }
    });
    
    // Cancel on Escape key
    editInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            cancelHandler();
        }
    });
}

function exitEditMode(taskItem, id, text) {
    const editInput = taskItem.querySelector('.edit-input');
    const taskText = taskItem.querySelector('.task-text');
    const taskActions = taskItem.querySelector('.task-actions');
    
    // Remove edit input
    if (editInput) {
        editInput.remove();
    }
    
    // Restore task text
    taskText.textContent = text;
    taskText.style.display = '';
    
    // Restore action buttons
    taskActions.innerHTML = `
        <button class="edit-btn">Edit</button>
        <button class="delete-btn">Delete</button>
    `;
    
    // Re-attach event listeners
    const editBtn = taskActions.querySelector('.edit-btn');
    const deleteBtn = taskActions.querySelector('.delete-btn');
    
    editBtn.addEventListener('click', () => enterEditMode(taskItem, id, text));
    deleteBtn.addEventListener('click', () => deleteTask(id));
}

async function clearCompletedTasks() {
    try {
        await TaskAPI.clearCompletedTasks();
        tasks = tasks.filter(task => !task.completed);
        renderTasks();
    } catch (error) {
        showError('Failed to clear completed tasks: ' + error.message);
    }
}

// Filter functions
function setFilter(e) {
    filterBtns.forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');
    currentFilter = e.target.dataset.filter;
    renderTasks();
}

// Event listeners
addBtn.addEventListener('click', addTask);

taskInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        addTask();
    }
});

filterBtns.forEach(btn => {
    btn.addEventListener('click', setFilter);
});

clearCompletedBtn.addEventListener('click', clearCompletedTasks);

// Initialize application
async function init() {
    try {
        tasks = await TaskAPI.getAllTasks();
        loading.style.display = 'none';
        renderTasks();
    } catch (error) {
        loading.textContent = 'Failed to load tasks';
        showError('Failed to load tasks: ' + error.message);
    }
}

// Start the application
init();