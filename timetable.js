async function generateWithGeminiAI() {
    const apiKey = document.getElementById('geminiApiKey').value.trim();
    
    if (!apiKey) {
        alert('Please enter your Gemini API key to use AI generation!');
        return;
    }
    
    const loadingMsg = document.getElementById('loadingMessage');
    loadingMsg.innerHTML = '<p style="color: var(--primary-color); font-size: 18px;"><span class="loading-spinner"></span> Gemini AI is generating your timetable...</p>';
    loadingMsg.style.display = 'block';
    
    try {
        const allSubjects = [...prioritySubjects, ...normalSubjects];
        
        if (allSubjects.length === 0) {
            alert('Please add subjects first!');
            loadingMsg.style.display = 'none';
            return;
        }
        
        const numRooms = parseInt(document.getElementById('numRooms').value);
        const numTeachers = parseInt(document.getElementById('numTeachers').value);
        
        const prompt = `You are an expert timetable scheduling AI. Generate a weekly timetable with these requirements:

DEPARTMENT: ${selectedDepartment}
AVAILABLE ROOMS: ${numRooms}
AVAILABLE TEACHERS: ${numTeachers}

PRIORITY SUBJECTS (Schedule these first and more frequently):
${prioritySubjects.map(s => `- ${s.name} by ${s.teacher} (${s.classesPerWeek} classes/week)`).join('\n')}

NORMAL SUBJECTS:
${normalSubjects.map(s => `- ${s.name} by ${s.teacher} (${s.classesPerWeek} classes/week)`).join('\n')}

CONSTRAINTS:
1. Days: Monday to Friday
2. Time slots: 9:00-10:00, 10:00-11:00, 11:00-12:00, 12:00-1:00 (LUNCH), 1:00-2:00, 2:00-3:00, 3:00-4:00
3. NO teacher can have two classes at the same time (strict conflict detection)
4. Avoid back-to-back classes for same teacher when possible
5. Distribute subjects evenly across the week
6. Priority subjects should get more slots
7. Assign rooms (Room 1, Room 2, etc.)

OUTPUT FORMAT (CRITICAL - ONLY JSON):
{
  "Monday": [
    {"time": "9:00-10:00", "subject": "Subject Name", "teacher": "Teacher Name", "room": "Room 1", "isPriority": true},
    ...
  ],
  ...
}

IMPORTANT: Return ONLY valid JSON. No markdown, no explanations, just the JSON object.`;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: prompt
                    }]
                }],
                generationConfig: {
                    temperature: 0.7,
                    topK: 40,
                    topP: 0.95,
                    maxOutputTokens: 2048,
                }
            })
        });
        
        if (!response.ok) {
            throw new Error('Gemini API request failed. Check your API key!');
        }
        
        const data = await response.json();
        let generatedText = data.candidates[0].content.parts[0].text;
        
        generatedText = generatedText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        
        const timetable = JSON.parse(generatedText);
        
        generatedTimetableData = timetable;
        displayTimetable('timetableContainer', timetable);
        document.getElementById('generatedTimetable').style.display = 'block';
        loadingMsg.style.display = 'none';
        
        alert('✨ Gemini AI has generated your timetable successfully!');
        
    } catch (error) {
        console.error('Gemini AI Error:', error);
        loadingMsg.style.display = 'none';
        
        if (confirm('Gemini AI generation failed. Use standard algorithm instead?')) {
            generateSmartTimetable();
        }
    }
}

function generateSmartTimetable() {
    document.getElementById('loadingMessage').style.display = 'block';
    
    setTimeout(() => {
        const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
        const timeSlots = [
            '9:00-10:00',
            '10:00-11:00', 
            '11:00-12:00',
            '12:00-1:00',
            '1:00-2:00',
            '2:00-3:00',
            '3:00-4:00'
        ];
        
        const numRooms = parseInt(document.getElementById('numRooms').value);
        const avoidBackToBack = document.getElementById('avoidBackToBack').checked;
        
        const allSubjects = [...prioritySubjects, ...normalSubjects];
        
        if (allSubjects.length === 0) {
            alert('Please add subjects first!');
            document.getElementById('loadingMessage').style.display = 'none';
            return;
        }
        
        let totalRequiredSlots = 0;
        allSubjects.forEach(subject => {
            totalRequiredSlots += subject.classesPerWeek;
        });
        
        const availableSlots = days.length * (timeSlots.length - 1);
        
        if (totalRequiredSlots > availableSlots) {
            alert(`Warning: Total classes required (${totalRequiredSlots}) exceeds available slots (${availableSlots})! Some classes may not fit.`);
        }
        
        let timetable = {};
        let teacherSchedule = {};
        let subjectCount = {};
        
        allSubjects.forEach(subject => {
            subjectCount[subject.name] = 0;
        });
        
        days.forEach(day => {
            timetable[day] = [];
            
            timeSlots.forEach((slot, slotIndex) => {
                if (slotIndex === 3) {
                    timetable[day].push({
                        time: slot,
                        subject: 'LUNCH BREAK',
                        teacher: '',
                        room: '',
                        isBreak: true
                    });
                    return;
                }
                
                const scheduleKey = `${day}-${slot}`;
                let scheduled = false;
                
                for (let subject of allSubjects) {
                    const isPriority = subject.type === 'priority';
                    const requiredClasses = subject.classesPerWeek;
                    
                    if (subjectCount[subject.name] >= requiredClasses) {
                        continue;
                    }
                    
                    if (!teacherSchedule[subject.teacher]) {
                        teacherSchedule[subject.teacher] = [];
                    }
                    
                    if (avoidBackToBack && slotIndex > 0 && slotIndex !== 4) {
                        const prevSlot = timeSlots[slotIndex - 1];
                        const prevKey = `${day}-${prevSlot}`;
                        if (teacherSchedule[subject.teacher].includes(prevKey)) {
                            continue;
                        }
                    }
                    
                    if (!teacherSchedule[subject.teacher].includes(scheduleKey)) {
                        const roomNum = (subjectCount[subject.name] % numRooms) + 1;
                        const room = `Room ${roomNum}`;
                        
                        timetable[day].push({
                            time: slot,
                            subject: subject.name,
                            teacher: subject.teacher,
                            room: room,
                            isPriority: isPriority
                        });
                        
                        teacherSchedule[subject.teacher].push(scheduleKey);
                        subjectCount[subject.name]++;
                        scheduled = true;
                        break;
                    }
                }
                
                if (!scheduled) {
                    timetable[day].push({
                        time: slot,
                        subject: 'Free Period',
                        teacher: '',
                        room: '',
                        isBreak: false
                    });
                }
            });
        });
        
        generatedTimetableData = timetable;
        displayTimetable('timetableContainer', timetable);
        document.getElementById('generatedTimetable').style.display = 'block';
        document.getElementById('loadingMessage').style.display = 'none';
        
        showTimetableStats(subjectCount, allSubjects);
    }, 800);
}

function showTimetableStats(subjectCount, allSubjects) {
    console.log('Timetable Statistics:', subjectCount);
    
    let statsHtml = '<div class="info-box" style="margin-top: 20px;"><h4>Classes Scheduled</h4><ul>';
    
    allSubjects.forEach(subject => {
        const scheduled = subjectCount[subject.name];
        const required = subject.classesPerWeek;
        const isPriority = subject.type === 'priority';
        const icon = isPriority ? 'Priority' : 'Normal';
        const status = scheduled >= required ? 'Complete' : 'Incomplete';
        
        statsHtml += `<li>${icon} - ${status} - <strong>${subject.name}</strong>: ${scheduled}/${required} classes scheduled</li>`;
    });
    
    statsHtml += '</ul></div>';
    document.getElementById('generatedTimetable').innerHTML += statsHtml;
}

function displayTimetable(containerId, timetable) {
    const container = document.getElementById(containerId);
    const days = Object.keys(timetable);
    
    let html = `
        <table>
            <thead>
                <tr>
                    <th>Time</th>
                    ${days.map(day => `<th>${day}</th>`).join('')}
                </tr>
            </thead>
            <tbody>
    `;
    
    const timeSlots = timetable[days[0]].map(slot => slot.time);
    
    timeSlots.forEach((time, index) => {
        html += '<tr>';
        html += `<td><strong>${time}</strong></td>`;
        
        days.forEach(day => {
            const slot = timetable[day][index];
            let cellClass = 'class-cell';
            
            if (slot.isBreak) {
                cellClass = 'break-cell';
            } else if (slot.isPriority) {
                cellClass = 'class-cell priority-cell';
            }
            
            html += `
                <td class="${cellClass}">
                    <strong>${slot.subject}</strong><br>
                    ${slot.teacher ? `<small>${slot.teacher}</small><br>` : ''}
                    ${slot.room ? `<small>${slot.room}</small>` : ''}
                </td>
            `;
        });
        
        html += '</tr>';
    });
    
    html += '</tbody></table>';
    container.innerHTML = html;
}

function releaseTimetable() {
    if (!generatedTimetableData) {
        alert('Please generate timetable first');
        return;
    }
    
    const btn = event.target;
    btn.textContent = 'Releasing...';
    btn.disabled = true;
    
    displayTimetable('finalTimetableContainer', generatedTimetableData);
    
    const timetableData = {
        department: selectedDepartment,
        weekStart: document.getElementById('weekStart').value,
        weekEnd: document.getElementById('weekEnd').value,
        numRooms: document.getElementById('numRooms').value,
        numTeachers: document.getElementById('numTeachers').value,
        prioritySubjects: prioritySubjects,
        normalSubjects: normalSubjects,
        timetable: generatedTimetableData,
        releasedAt: firebase.firestore.FieldValue.serverTimestamp(),
        releasedBy: sessionStorage.getItem('adminEmail') || 'admin',
        status: 'active',
        totalSubjects: prioritySubjects.length + normalSubjects.length
    };
    
    db.collection('timetables').doc(selectedDepartment).set(timetableData)
        .then(() => {
            console.log('Timetable saved to Firebase');
            
            updateDashboardStats();
            
            alert('Timetable released successfully! Students can now view it.');
            
            setTimeout(() => {
                if (confirm('Timetable released! Go back to dashboard?')) {
                    backToDashboard();
                }
            }, 1000);
        })
        .catch((error) => {
            console.error('Error saving to Firebase:', error);
            alert('Error releasing timetable: ' + error.message);
        })
        .finally(() => {
            btn.textContent = 'Release to Students';
            btn.disabled = false;
        });
}

function updateDashboardStats() {
    db.collection('timetables').get()
        .then((querySnapshot) => {
            let activeTimetables = 0;
            let totalTeachers = 0;
            let totalSubjects = 0;
            let totalRooms = 0;
            
            const departments = ['CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL'];
            const deptStats = {};
            
            querySnapshot.forEach((doc) => {
                const data = doc.data();
                if (data.status === 'active') {
                    activeTimetables++;
                }
                
                totalTeachers += parseInt(data.numTeachers || 0);
                totalRooms += parseInt(data.numRooms || 0);
                totalSubjects += parseInt(data.totalSubjects || 0);
                
                deptStats[doc.id] = {
                    status: data.status || 'pending',
                    teachers: data.numTeachers,
                    rooms: data.numRooms,
                    subjects: data.totalSubjects
                };
            });
            
            document.getElementById('totalDepartments').textContent = departments.length;
            document.getElementById('activeTimetables').textContent = activeTimetables;
            document.getElementById('pendingTimetables').textContent = departments.length - activeTimetables;
            document.getElementById('totalTeachers').textContent = totalTeachers;
            
            departments.forEach(dept => {
                const card = document.querySelector(`.dept-${dept.toLowerCase()}`);
                if (card && deptStats[dept]) {
                    const status = deptStats[dept].status;
                    card.setAttribute('data-status', status);
                    
                    const statusPill = card.querySelector('.status-pill');
                    if (statusPill) {
                        if (status === 'active') {
                            statusPill.className = 'status-pill status-active';
                            statusPill.innerHTML = '<span class="status-dot"></span> Timetable Active';
                        } else {
                            statusPill.className = 'status-pill status-pending';
                            statusPill.innerHTML = '<span class="status-dot"></span> No Timetable';
                        }
                    }
                }
            });
        })
        .catch((error) => {
            console.error('Error updating stats:', error);
        });
}

function loadDashboardData() {
    db.collection('timetables').onSnapshot((snapshot) => {
        let activeTimetables = 0;
        let totalTeachers = 0;
        let totalSubjects = 0;
        
        const departments = ['CSE', 'IT', 'ECE', 'EEE', 'MECH', 'CIVIL'];
        const deptStats = {};
        
        snapshot.forEach((doc) => {
            const data = doc.data();
            if (data.status === 'active') {
                activeTimetables++;
            }
            
            totalTeachers += parseInt(data.numTeachers || 0);
            totalSubjects += parseInt(data.totalSubjects || 0);
            
            deptStats[doc.id] = {
                status: data.status || 'pending',
                teachers: data.numTeachers,
                rooms: data.numRooms,
                subjects: data.totalSubjects
            };
        });
        
        const totalDepartments = departments.length;
        const pendingTimetables = totalDepartments - activeTimetables;
        
        document.getElementById('totalDepartments').textContent = totalDepartments;
        document.getElementById('activeTimetables').textContent = activeTimetables;
        document.getElementById('pendingTimetables').textContent = pendingTimetables;
        document.getElementById('totalTeachers').textContent = totalTeachers || 52;
        
        departments.forEach(dept => {
            const card = document.querySelector(`.dept-${dept.toLowerCase()}`);
            if (card) {
                if (deptStats[dept]) {
                    const status = deptStats[dept].status;
                    card.setAttribute('data-status', status);
                    
                    const statusPill = card.querySelector('.status-pill');
                    if (statusPill) {
                        if (status === 'active') {
                            statusPill.className = 'status-pill status-active';
                            statusPill.innerHTML = '<span class="status-dot"></span> Timetable Active';
                        } else {
                            statusPill.className = 'status-pill status-pending';
                            statusPill.innerHTML = '<span class="status-dot"></span> No Timetable';
                        }
                    }
                    
                    const metrics = card.querySelectorAll('.metric-value');
                    if (metrics.length >= 3) {
                        metrics[0].textContent = deptStats[dept].teachers || '0';
                        metrics[1].textContent = deptStats[dept].rooms || '0';
                        metrics[2].textContent = deptStats[dept].subjects || '0';
                    }
                } else {
                    card.setAttribute('data-status', 'pending');
                    const statusPill = card.querySelector('.status-pill');
                    if (statusPill) {
                        statusPill.className = 'status-pill status-pending';
                        statusPill.innerHTML = '<span class="status-dot"></span> No Timetable';
                    }
                }
            }
        });
        
        const activeProgress = (activeTimetables / totalDepartments) * 100;
        const pendingProgress = (pendingTimetables / totalDepartments) * 100;
        
        const progressBars = document.querySelectorAll('.progress-bar');
        if (progressBars.length >= 3) {
            progressBars[1].style.width = activeProgress + '%';
            progressBars[2].style.width = pendingProgress + '%';
        }
    }, (error) => {
        console.error('Error loading dashboard data:', error);
    });
}

function loadStudentTimetable() {
    const dept = document.getElementById('studentDepartment').value;
    
    if (!dept) {
        document.getElementById('studentTimetableView').innerHTML = '';
        document.getElementById('studentActions').style.display = 'none';
        return;
    }
    
    document.getElementById('studentTimetableView').innerHTML = `
        <div class="info-box">
            <p>Loading timetable for ${dept} department...</p>
        </div>
    `;
    
    db.collection('timetables').doc(dept).get()
        .then((doc) => {
            if (doc.exists) {
                const data = doc.data();
                
                let html = `
                    <div class="info-box">
                        <h3>${dept} Department Timetable</h3>
                        <p>Week: ${data.weekStart} to ${data.weekEnd}</p>
                        <p><small>Released: ${data.releasedAt ? data.releasedAt.toDate().toLocaleString() : 'Recently'}</small></p>
                    </div>
                    <div id="studentTimetableTable"></div>
                `;
                
                document.getElementById('studentTimetableView').innerHTML = html;
                displayTimetable('studentTimetableTable', data.timetable);
                document.getElementById('studentActions').style.display = 'flex';
            } else {
                document.getElementById('studentTimetableView').innerHTML = `
                    <div class="info-box" style="background: #fff3cd; border-color: #ffc107;">
                        <strong>No timetable available</strong><br>
                        The timetable for ${dept} department has not been released yet.
                    </div>
                `;
                document.getElementById('studentActions').style.display = 'none';
            }
        })
        .catch((error) => {
            console.error('Error loading timetable:', error);
            document.getElementById('studentTimetableView').innerHTML = `
                <div class="error-message">
                    <strong>Error loading timetable</strong><br>
                    ${error.message}
                </div>
            `;
            document.getElementById('studentActions').style.display = 'none';
        });
}

function downloadTimetable() {
    alert('Download feature: Use html2canvas library to capture and download the timetable as an image. For MVP demo, use Print and Save as PDF instead!');
}