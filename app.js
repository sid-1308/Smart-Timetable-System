let currentStep = 1;
let prioritySubjects = [];
let normalSubjects = [];
let generatedTimetableData = null;
let selectedDepartment = '';

function toggleTheme() {
    const html = document.documentElement;
    const currentTheme = html.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    html.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    
    const icon = document.getElementById('themeIcon');
    const btn = document.querySelector('.theme-toggle');
    
    if (newTheme === 'dark') {
        icon.textContent = '☀️';
        btn.innerHTML = '<span id="themeIcon">☀️</span> Light Mode';
    } else {
        icon.textContent = '🌙';
        btn.innerHTML = '<span id="themeIcon">🌙</span> Dark Mode';
    }
}

function toggleGeminiOptions() {
    const useAI = document.getElementById('useGeminiAI').checked;
    const btnText = document.getElementById('generateBtnText');
    
    if (useAI) {
        btnText.innerHTML = '🤖 Generate with Gemini AI';
    } else {
        btnText.textContent = 'Generate Smart Timetable';
    }
}

function generateTimetable() {
    const useAI = document.getElementById('useGeminiAI').checked;
    
    if (useAI) {
        generateWithGeminiAI();
    } else {
        generateSmartTimetable();
    }
}

function startTimetableCreation() {
    document.getElementById('dashboardView').style.display = 'none';
    document.getElementById('timetableCreationView').style.display = 'block';
    
    currentStep = 1;
    for (let i = 1; i <= 6; i++) {
        document.getElementById(`step${i}-content`).style.display = i === 1 ? 'block' : 'none';
        document.getElementById(`step-${i}`).classList.remove('active', 'completed');
    }
    document.getElementById('step-1').classList.add('active');
}

function backToDashboard() {
    document.getElementById('dashboardView').style.display = 'block';
    document.getElementById('timetableCreationView').style.display = 'none';
    
    prioritySubjects = [];
    normalSubjects = [];
    generatedTimetableData = null;
    selectedDepartment = '';
    
    document.getElementById('priorityList').innerHTML = '';
    document.getElementById('normalList').innerHTML = '';
    
    loadDashboardData();
}

function viewDepartmentDetails(deptCode) {
    alert(`Department Details: ${deptCode}\n\nClick "Create New Timetable" to start scheduling for any department.`);
}

function manageDepartment(deptCode) {
    if (confirm(`Do you want to create a timetable for ${deptCode} department?`)) {
        document.getElementById('department').value = deptCode;
        startTimetableCreation();
        nextStep(2);
    }
}

function filterDepts(filter) {
    const cards = document.querySelectorAll('.modern-dept-card');
    const buttons = document.querySelectorAll('.btn-filter');
    
    buttons.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    cards.forEach(card => {
        const status = card.getAttribute('data-status');
        if (filter === 'all') {
            card.style.display = 'block';
        } else {
            card.style.display = status === filter ? 'block' : 'none';
        }
    });
}

function refreshDashboard() {
    const btn = event.target.closest('.btn-icon-only');
    btn.style.pointerEvents = 'none';
    
    loadDashboardData();
    
    setTimeout(() => {
        alert('Dashboard refreshed with latest data!');
        btn.style.pointerEvents = 'auto';
    }, 1000);
}

function updateCurrentDate() {
    const dateElement = document.getElementById('currentDate');
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    dateElement.textContent = now.toLocaleDateString('en-US', options);
}

function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(pageId).classList.add('active');
}

function nextStep(step) {
    if (step === 2) {
        const dept = document.getElementById('department').value;
        if (!dept) {
            alert('Please select a department');
            return;
        }
        selectedDepartment = dept;
    }
    
    if (step === 3) {
        const rooms = document.getElementById('numRooms').value;
        const teachers = document.getElementById('numTeachers').value;
        if (!rooms || !teachers) {
            alert('Please enter infrastructure details');
            return;
        }
    }
    
    if (step === 4) {
        if (prioritySubjects.length === 0 && normalSubjects.length === 0) {
            alert('Please add at least one subject');
            return;
        }
    }
    
    if (step === 5) {
        const weekStart = document.getElementById('weekStart').value;
        const weekEnd = document.getElementById('weekEnd').value;
        if (!weekStart || !weekEnd) {
            alert('Please select week dates');
            return;
        }
    }
    
    for (let i = 1; i <= 6; i++) {
        document.getElementById(`step${i}-content`).style.display = 'none';
        document.getElementById(`step-${i}`).classList.remove('active');
    }
    
    for (let i = 1; i < step; i++) {
        document.getElementById(`step-${i}`).classList.add('completed');
    }
    
    document.getElementById(`step${step}-content`).style.display = 'block';
    document.getElementById(`step-${step}`).classList.add('active');
    currentStep = step;
}

function addSubject(type) {
    const subjectInput = document.getElementById(type + 'Subject');
    const teacherInput = document.getElementById(type + 'Teacher');
    const classesInput = document.getElementById(type + 'Classes');
    
    const subjectName = subjectInput.value.trim();
    const teacherName = teacherInput.value.trim();
    const classesPerWeek = parseInt(classesInput.value);
    
    if (!subjectName || !teacherName) {
        alert('Please enter both subject and teacher name');
        return;
    }
    
    if (!classesPerWeek || classesPerWeek < 1) {
        alert('Please enter valid number of classes (minimum 1)');
        return;
    }
    
    const subject = {
        name: subjectName,
        teacher: teacherName,
        classesPerWeek: classesPerWeek,
        type: type
    };
    
    if (type === 'priority') {
        prioritySubjects.push(subject);
        updateSubjectList('priorityList', prioritySubjects, type);
    } else {
        normalSubjects.push(subject);
        updateSubjectList('normalList', normalSubjects, type);
    }
    
    subjectInput.value = '';
    teacherInput.value = '';
    classesInput.value = type === 'priority' ? '4' : '3';
}

function updateSubjectList(listId, subjects, type) {
    const list = document.getElementById(listId);
    list.innerHTML = '';
    
    subjects.forEach((subject, index) => {
        const li = document.createElement('li');
        li.className = 'subject-item';
        li.innerHTML = `
            <div>
                <strong>${subject.name}</strong><br>
                <small>Teacher: ${subject.teacher} | Classes: ${subject.classesPerWeek}/week</small>
            </div>
            <button onclick="removeSubject('${type}', ${index})">Remove</button>
        `;
        list.appendChild(li);
    });
}

function removeSubject(type, index) {
    if (type === 'priority') {
        prioritySubjects.splice(index, 1);
        updateSubjectList('priorityList', prioritySubjects, type);
    } else {
        normalSubjects.splice(index, 1);
        updateSubjectList('normalList', normalSubjects, type);
    }
}

window.onload = function() {
    const today = new Date();
    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + 7);
    
    document.getElementById('weekStart').value = today.toISOString().split('T')[0];
    document.getElementById('weekEnd').value = nextWeek.toISOString().split('T')[0];
    
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    
    if (savedTheme === 'dark') {
        document.getElementById('themeIcon').textContent = '☀️';
        document.querySelector('.theme-toggle').innerHTML = '<span id="themeIcon">☀️</span> Light Mode';
    }
    
    updateCurrentDate();
    
    console.log('Smart Timetable System Loaded');
    console.log('Firebase Status: Ready');
}