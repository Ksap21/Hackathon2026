// ─── StudySync Attendance, Scheduler & File Storage JS ────────────────────────
(function() {
    // 1. Data Store
    const Store = {
        getClasses: () => JSON.parse(localStorage.getItem('sync_classes')) || [],
        saveClass: (cls) => {
            const classes = Store.getClasses();
            classes.push(cls);
            localStorage.setItem('sync_classes', JSON.stringify(classes));
        },
        getHistory: () => JSON.parse(localStorage.getItem('sync_history')) || [],
        saveHistory: (record) => {
            const history = Store.getHistory();
            history.unshift(record); // Add to beginning
            localStorage.setItem('sync_history', JSON.stringify(history));
        }
    };

    // 2. Application State
    let state = {
        view: 'dashboard', 
        checkinStep: 'none', 
        streak: 0,
        activeClass: null,
        notifiedClasses: JSON.parse(localStorage.getItem('sync_notified')) || [] 
    };

    // Request Notification Permissions
    if ("Notification" in window && Notification.permission !== "granted" && Notification.permission !== "denied") {
        Notification.requestPermission();
    }

    // 3. Logic & Time Checking
    function calculateStreak() {
        const history = Store.getHistory();
        let currentStreak = 0;
        for (let rec of history) {
            if (rec.attended) currentStreak++;
            else break; 
        }
        state.streak = currentStreak;
    }

    function checkSchedule() {
        const now = new Date();
        const dayName = now.toLocaleDateString('en-US', { weekday: 'long' });
        const classes = Store.getClasses();

        classes.forEach(cls => {
            if (!cls.days.includes(dayName)) return;

            const [startH, startM] = cls.startTime.split(':').map(Number);
            const [endH, endM] = cls.endTime.split(':').map(Number);
            
            const classStart = new Date(now); classStart.setHours(startH, startM, 0);
            const classEnd = new Date(now); classEnd.setHours(endH, endM, 0);
            
            const minutesUntilStart = (classStart - now) / 60000;

            // Notify 30 mins before
            const notifyKey = `${cls.name}-${now.toLocaleDateString()}`;
            if (minutesUntilStart > 0 && minutesUntilStart <= 30 && !state.notifiedClasses.includes(notifyKey)) {
                if (Notification.permission === "granted") {
                    new Notification("Class in 30 Minutes!", { body: `${cls.name} starts at ${cls.startTime}.` });
                } else {
                    alert(`Reminder: ${cls.name} starts in ${Math.round(minutesUntilStart)} minutes!`);
                }
                state.notifiedClasses.push(notifyKey);
                localStorage.setItem('sync_notified', JSON.stringify(state.notifiedClasses));
            }

            // Post-class attendance prompt
            if (now >= classEnd) {
                const history = Store.getHistory();
                const alreadyLogged = history.find(h => h.date === now.toLocaleDateString() && h.className === cls.name);
                
                if (!alreadyLogged && state.checkinStep === 'none') {
                    state.activeClass = cls;
                    state.checkinStep = 'ask';
                    renderApp();
                }
            }
        });
    }

    // --- FILE EXPORT / IMPORT FIXES ---
    function exportData(e) {
        if(e) e.preventDefault(); // Stop any form submission
        try {
            const data = {
                classes: Store.getClasses(),
                history: Store.getHistory(),
                streak: state.streak
            };
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2));
            const downloadAnchorNode = document.createElement('a');
            downloadAnchorNode.setAttribute("href", dataStr);
            downloadAnchorNode.setAttribute("download", "studysync_backup.json");
            document.body.appendChild(downloadAnchorNode); // Required for Firefox
            downloadAnchorNode.click();
            downloadAnchorNode.remove();
        } catch (error) {
            console.error("Export failed:", error);
            alert("There was an error exporting your data.");
        }
    }

    function importData(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                localStorage.setItem('sync_classes', JSON.stringify(data.classes || []));
                localStorage.setItem('sync_history', JSON.stringify(data.history || []));
                alert("Data successfully loaded!");
                renderApp();
            } catch (err) {
                alert("Invalid file format. Please upload a valid JSON backup.");
            }
        };
        reader.readAsText(file);
    }

    // 4. UI Rendering
    function renderApp() {
        calculateStreak();
        renderStats();
        renderClassesTable(); // NEW: Show added classes explicitly
        renderHistoryTable(); 
        
        const card = document.getElementById('checkinCard');
        if (!card) return;

        if (state.view === 'add_class') {
            renderAddClassForm(card);
        } else {
            renderCheckin(card);
        }
    }

    function renderStats() {
        const container = document.getElementById('attStats');
        if (!container) return;
        
        const history = Store.getHistory();
        const classes = Store.getClasses();
        
        container.innerHTML = `
            <div class="att-stat-card streak-card">
                <div class="att-stat-val" style="color:#f59e0b">🔥 ${state.streak}</div>
                <div class="att-stat-label">Day Streak</div>
            </div>
            <div class="att-stat-card">
                <div class="att-stat-val">${classes.length}</div>
                <div class="att-stat-label">Classes Enrolled</div>
            </div>
            <div class="att-stat-card">
                <div class="att-stat-val">${history.filter(h => h.attended).length}</div>
                <div class="att-stat-label">Classes Attended</div>
            </div>
        `;
    }

    // NEW: Function to render the list of enrolled classes
    function renderClassesTable() {
        const container = document.getElementById('classesContainer'); // You'll need a div with this ID in your HTML
        if (!container) return; // Fails silently if you haven't added it to HTML yet
        
        const classes = Store.getClasses();
        container.innerHTML = '<h3>My Enrolled Classes</h3>';
        
        if (classes.length === 0) {
            container.innerHTML += '<p>No classes added yet.</p>';
            return;
        }

        let html = '<table style="width:100%; text-align:left; border-collapse:collapse; margin-bottom:20px;">';
        html += '<tr><th>Class Name</th><th>Days</th><th>Time</th></tr>';
        classes.forEach(c => {
            html += `<tr>
                <td style="padding:8px; border-bottom:1px solid #ddd;"><strong>${c.name}</strong></td>
                <td style="padding:8px; border-bottom:1px solid #ddd;">${c.days.join(', ')}</td>
                <td style="padding:8px; border-bottom:1px solid #ddd;">${c.startTime} - ${c.endTime}</td>
            </tr>`;
        });
        html += '</table>';
        container.innerHTML += html;
    }

    function renderHistoryTable() {
        const tbody = document.getElementById('historyBody');
        if (!tbody) return;
        
        const history = Store.getHistory();
        tbody.innerHTML = '';
        
        if (history.length === 0) {
            tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;">No attendance logged yet.</td></tr>`;
            return;
        }

        history.forEach(rec => {
            // Include a small snippet of the topic if it exists
            const topicSpan = rec.topic ? `<br><small style="color:gray;">Topic: ${rec.topic}</small>` : '';
            
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${rec.date}</td>
                <td><strong>${rec.className}</strong>${topicSpan}</td>
                <td><span class="badge ${rec.attended ? 'badge-green' : 'badge-red'}">${rec.attended ? '✓ Attended' : '✗ Absent'}</span></td>
            `;
            tbody.appendChild(tr);
        });
    }

    function renderAddClassForm(card) {
        card.innerHTML = `
            <div class="checkin-header">➕ Add New Class</div>
            <div class="form-group" style="text-align:left; margin-bottom:10px;">
                <label class="form-label">Class Name</label>
                <input type="text" id="clsName" class="form-input" placeholder="e.g., CS 101">
            </div>
            <div class="form-group" style="text-align:left; margin-bottom:10px;">
                <label class="form-label">Professor's Email</label>
                <input type="email" id="clsEmail" class="form-input" placeholder="prof@university.edu">
            </div>
            <div class="form-group" style="text-align:left; margin-bottom:10px;">
                <label class="form-label">Days</label>
                <select id="clsDays" class="form-select" multiple style="height:80px;">
                    <option value="Monday">Monday</option>
                    <option value="Tuesday">Tuesday</option>
                    <option value="Wednesday">Wednesday</option>
                    <option value="Thursday">Thursday</option>
                    <option value="Friday">Friday</option>
                </select>
                <small style="color:gray">Hold Ctrl/Cmd to select multiple</small>
            </div>
            <div style="display:flex; gap:10px; margin-bottom:15px;">
                <div class="form-group" style="flex:1;">
                    <label class="form-label">Start Time</label>
                    <input type="time" id="clsStart" class="form-input">
                </div>
                <div class="form-group" style="flex:1;">
                    <label class="form-label">End Time</label>
                    <input type="time" id="clsEnd" class="form-input">
                </div>
            </div>
            <div style="display:flex; gap:10px;">
                <button type="button" class="btn btn-primary" id="btnSaveClass" style="flex:1;">Save Class</button>
                <button type="button" class="btn btn-outline" id="btnCancelClass" style="flex:1;">Cancel</button>
            </div>
        `;

        document.getElementById('btnCancelClass').onclick = () => { state.view = 'dashboard'; renderApp(); };
        document.getElementById('btnSaveClass').onclick = () => {
            const daysSelect = document.getElementById('clsDays');
            const selectedDays = Array.from(daysSelect.selectedOptions).map(opt => opt.value);
            
            if (!document.getElementById('clsName').value || selectedDays.length === 0) {
                alert("Please fill in the name and days.");
                return;
            }

            Store.saveClass({
                name: document.getElementById('clsName').value,
                profEmail: document.getElementById('clsEmail').value,
                days: selectedDays,
                startTime: document.getElementById('clsStart').value,
                endTime: document.getElementById('clsEnd').value
            });
            state.view = 'dashboard';
            renderApp();
        };
    }

    function renderCheckin(card) {
        if (state.checkinStep === 'none') {
            card.innerHTML = `
                <div style="text-align:center; padding: 20px;">
                    <h3>Dashboard Ready</h3>
                    <div style="display:flex; gap:10px; justify-content:center; margin-top:15px;">
                        <button type="button" class="btn btn-primary" id="btnAddNewClass">+ Add Class</button>
                    </div>
                    
                    <hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;">
                    
                    <div style="text-align:left;">
                        <strong>Data Backup:</strong><br>
                        <button type="button" class="btn btn-sm btn-outline" id="btnExportData" style="margin-top:10px;">💾 Export Data</button>
                        <label class="btn btn-sm btn-outline" style="margin-top:10px; display:inline-block; cursor:pointer;">
                            📂 Import Data
                            <input type="file" id="btnImportData" accept=".json" style="display:none;">
                        </label>
                    </div>
                </div>
            `;
            document.getElementById('btnAddNewClass').onclick = () => { state.view = 'add_class'; renderApp(); };
            document.getElementById('btnExportData').onclick = exportData; // Fixed function
            document.getElementById('btnImportData').onchange = (e) => {
                if (e.target.files.length > 0) importData(e.target.files[0]);
            };
        }
        else if (state.checkinStep === 'ask') {
            const cls = state.activeClass;
            card.innerHTML = `
                <div class="checkin-header">Class Finished</div>
                <div class="checkin-date">Your class <strong>${cls.name}</strong> just ended.</div>
                <p>Did you attend the lecture?</p>
                <div class="checkin-options">
                    <button type="button" class="checkin-opt yes" id="btnYes">✅ Yes</button>
                    <button type="button" class="checkin-opt no" id="btnNo">❌ No</button>
                </div>
            `;
            // If YES, move to the NEW Notes Form instead of saving instantly
            document.getElementById('btnYes').onclick = () => { state.checkinStep = 'notes_form'; renderApp(); };
            document.getElementById('btnNo').onclick = () => { state.checkinStep = 'no_options'; renderApp(); };
        } 
        // NEW FEATURE: The Notes Form
        else if (state.checkinStep === 'notes_form') {
            const cls = state.activeClass;
            card.innerHTML = `
                <div class="notes-form">
                    <h3>📝 What did you learn?</h3>
                    <p>Record a quick summary for <strong>${cls.name}</strong> to help you study later.</p>
                    
                    <div class="form-group" style="text-align:left; margin-top:15px;">
                        <label class="form-label">Main Topic</label>
                        <input type="text" id="logTopic" class="form-input" placeholder="e.g., Binary Search Trees">
                    </div>
                    
                    <div class="form-group" style="text-align:left;">
                        <label class="form-label">Key Takeaways & Notes</label>
                        <textarea id="logNotes" class="form-input" style="height:100px; resize:vertical;" placeholder="Write your notes here..."></textarea>
                    </div>
                    
                    <button type="button" class="btn btn-primary" id="btnSaveNotes" style="width:100%; margin-top:10px;">✅ Save Attendance & Notes</button>
                </div>
            `;
            document.getElementById('btnSaveNotes').onclick = () => {
                const topicData = document.getElementById('logTopic').value;
                const notesData = document.getElementById('logNotes').value;
                handleAttendance(true, topicData, notesData);
            };
        }
        else if (state.checkinStep === 'no_options') {
            const cls = state.activeClass;
            const mailtoLink = `mailto:${cls.profEmail || ''}?subject=Absence Notification - ${cls.name}&body=Dear Professor,%0A%0AI apologize, but I was unable to attend ${cls.name} today. How can I best catch up?`;

            card.innerHTML = `
                <div class="notes-form">
                    <h3>😟 Missed Class?</h3>
                    <div class="recovery-opts">
                        <a href="${mailtoLink}" class="recovery-opt" style="text-decoration:none;">
                            <div class="recovery-icon">📧</div>
                            <div class="recovery-info"><div class="recovery-title">Email Professor</div></div>
                        </a>
                    </div>
                    <button type="button" class="btn btn-outline" id="btnSkip" style="margin-top:15px; width:100%;">Log Absence</button>
                </div>
            `;
            document.getElementById('btnSkip').onclick = () => handleAttendance(false, "", "");
        }
    }

    // Updated to accept notes data
    function handleAttendance(didAttend, topic = "", notes = "") {
        Store.saveHistory({
            date: new Date().toLocaleDateString(),
            className: state.activeClass.name,
            attended: didAttend,
            topic: topic,
            notes: notes
        });
        state.checkinStep = 'none';
        state.activeClass = null;
        renderApp();
    }

    function init() {
        renderApp();
        setInterval(checkSchedule, 60000);
        checkSchedule();
    }

    init();
})();
