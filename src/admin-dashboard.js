import { initIcons, showToast } from './utils.js';
import { supabase } from './supabase.js';

initIcons();

// Auth Check
(async () => {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (!session || error) {
        window.location.href = '/admin/login.html';
    }
})();

// Logout
document.getElementById('logout-btn').addEventListener('click', async () => {
    await supabase.auth.signOut();
    window.location.href = '/admin/login.html';
});

// --- Mobile Sidebar Logic ---
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const closeSidebarBtn = document.getElementById('close-sidebar-btn');
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebar-overlay');

function toggleSidebar() {
    const isClosed = sidebar.classList.contains('-translate-x-full');
    if (isClosed) {
        sidebar.classList.remove('-translate-x-full');
        sidebarOverlay.classList.remove('hidden');
    } else {
        sidebar.classList.add('-translate-x-full');
        sidebarOverlay.classList.add('hidden');
    }
}

mobileMenuBtn.addEventListener('click', toggleSidebar);
closeSidebarBtn.addEventListener('click', toggleSidebar);
sidebarOverlay.addEventListener('click', toggleSidebar);


// Navigation
const navStudents = document.getElementById('nav-students');
const navUpload = document.getElementById('nav-upload');
const navExams = document.getElementById('nav-exams');
const navSettings = document.getElementById('nav-settings');

const viewStudents = document.getElementById('view-students');
const viewUpload = document.getElementById('view-upload');
const viewExams = document.getElementById('view-exams');
const viewSettings = document.getElementById('view-settings');

function switchView(view) {
    // Close sidebar on mobile
    if (!sidebar.classList.contains('-translate-x-full') && window.innerWidth < 768) {
        toggleSidebar();
    }

    // Reset all
    [viewStudents, viewUpload, viewExams, viewSettings].forEach(el => el.classList.add('hidden'));
    [navStudents, navUpload, navExams, navSettings].forEach(el => {
        el.classList.remove('bg-brand-800', 'text-white');
        el.classList.add('hover:bg-brand-800', 'text-brand-100');
    });

    // Activate specific
    if (view === 'students') {
        viewStudents.classList.remove('hidden');
        navStudents.classList.add('bg-brand-800', 'text-white');
        navStudents.classList.remove('hover:bg-brand-800', 'text-brand-100');
        loadExamFilter();
        fetchStudents();
    } else if (view === 'upload') {
        viewUpload.classList.remove('hidden');
        navUpload.classList.add('bg-brand-800', 'text-white');
        navUpload.classList.remove('hover:bg-brand-800', 'text-brand-100');
        loadExamsDropdown();
    } else if (view === 'exams') {
        viewExams.classList.remove('hidden');
        navExams.classList.add('bg-brand-800', 'text-white');
        navExams.classList.remove('hover:bg-brand-800', 'text-brand-100');
        fetchExams();
    } else if (view === 'settings') {
        viewSettings.classList.remove('hidden');
        navSettings.classList.add('bg-brand-800', 'text-white');
        navSettings.classList.remove('hover:bg-brand-800', 'text-brand-100');
        loadSettings();
    }
}

navStudents.addEventListener('click', () => switchView('students'));
navUpload.addEventListener('click', () => switchView('upload'));
navExams.addEventListener('click', () => switchView('exams'));
navSettings.addEventListener('click', () => switchView('settings'));

// --- Settings Logic ---
async function loadSettings() {
    const { data, error } = await supabase.from('university_settings').select('*').single();
    if (data) {
        document.getElementById('set-uni-name').value = data.uni_name || '';
        document.getElementById('set-uni-sub').value = data.uni_sub_header || '';
        document.getElementById('set-admit-title').value = data.admit_title || '';
        document.getElementById('set-controller-name').value = data.controller_name || '';
        document.getElementById('set-logo-url').value = data.logo_url || '';
        document.getElementById('set-sign-url').value = data.controller_sign_url || '';
        document.getElementById('set-principal-text').value = data.principal_sign_placeholder || '';
    }
}

document.getElementById('save-settings-btn').addEventListener('click', async () => {
    const settings = {
        uni_name: document.getElementById('set-uni-name').value,
        uni_sub_header: document.getElementById('set-uni-sub').value,
        admit_title: document.getElementById('set-admit-title').value,
        controller_name: document.getElementById('set-controller-name').value,
        logo_url: document.getElementById('set-logo-url').value,
        controller_sign_url: document.getElementById('set-sign-url').value,
        principal_sign_placeholder: document.getElementById('set-principal-text').value,
    };

    // Upsert (assuming single row, but we don't have ID easily, so we fetch first)
    const { data: existing } = await supabase.from('university_settings').select('id').single();
    
    let error;
    if (existing) {
        ({ error } = await supabase.from('university_settings').update(settings).eq('id', existing.id));
    } else {
        ({ error } = await supabase.from('university_settings').insert(settings));
    }

    if (error) showToast('Failed to save settings', 'error');
    else showToast('Settings saved successfully', 'success');
});

document.getElementById('init-settings-btn').addEventListener('click', async () => {
    if(!confirm('Reset to default settings?')) return;
    const defaults = {
        uni_name: 'National University',
        uni_sub_header: 'Gazipur, Bangladesh',
        logo_url: 'https://upload.wikimedia.org/wikipedia/en/thumb/c/cd/National_University%2C_Bangladesh_logo.svg/1200px-National_University%2C_Bangladesh_logo.svg.png',
        admit_title: 'Admit Card',
        controller_name: 'Badruzzaman',
        principal_sign_placeholder: 'Seal and Signature of Principal'
    };
    
    // Clear table then insert
    await supabase.from('university_settings').delete().neq('uni_name', 'XYZ'); // Delete all
    const { error } = await supabase.from('university_settings').insert(defaults);
    
    if (error) showToast('Failed to init defaults', 'error');
    else {
        showToast('Defaults initialized', 'success');
        loadSettings();
    }
});


// --- Exam Management Logic ---
// (Existing code remains same, just ensuring it's here)
const examJsonInput = document.getElementById('exam-json-input');
const createExamBtn = document.getElementById('create-exam-btn');
const examFileName = document.getElementById('exam-file-name');
let selectedExamFile = null;

examJsonInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
        selectedExamFile = e.target.files[0];
        examFileName.textContent = selectedExamFile.name;
        examFileName.classList.remove('hidden');
        createExamBtn.disabled = false;
    }
});

createExamBtn.addEventListener('click', async () => {
    if (!selectedExamFile) return;
    createExamBtn.disabled = true;
    createExamBtn.textContent = 'Validating...';

    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const json = JSON.parse(e.target.result);
            if (!json.title || !json.year) throw new Error('Invalid JSON: Missing "title" or "year"');
            if (!json.subjects || !Array.isArray(json.subjects)) throw new Error('Invalid JSON: Missing "subjects" array');
            
            const { error } = await supabase.from('exams').insert({
                title: json.title,
                year: json.year,
                details: { subjects: json.subjects }
            });

            if (error) throw error;
            showToast('Exam created successfully', 'success');
            fetchExams();
            examJsonInput.value = '';
            selectedExamFile = null;
            examFileName.classList.add('hidden');

        } catch (err) {
            showToast(err.message, 'error');
        } finally {
            createExamBtn.disabled = false;
            createExamBtn.textContent = 'Create Exam';
        }
    };
    reader.readAsText(selectedExamFile);
});

async function fetchExams() {
    const tbody = document.getElementById('exams-table-body');
    tbody.innerHTML = '<tr><td colspan="4" class="px-6 py-8 text-center text-gray-500">Loading...</td></tr>';
    const { data, error } = await supabase.from('exams').select('*').order('created_at', { ascending: false });
    if (error || !data) { tbody.innerHTML = ''; return; }
    
    tbody.innerHTML = '';
    data.forEach(exam => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="px-6 py-4 font-medium">${exam.title}</td>
            <td class="px-6 py-4 text-gray-500">${exam.year}</td>
            <td class="px-6 py-4 text-xs text-gray-500">${new Date(exam.created_at).toLocaleDateString()}</td>
            <td class="px-6 py-4 text-right"><button class="text-red-600 hover:underline delete-exam-btn" data-id="${exam.id}">Delete</button></td>
        `;
        tbody.appendChild(tr);
    });
    document.querySelectorAll('.delete-exam-btn').forEach(btn => {
        btn.addEventListener('click', (e) => deleteExam(e.target.dataset.id));
    });
}

async function deleteExam(id) {
    if(!confirm('Delete this exam? All associated students will be deleted.')) return;
    // Cascading delete handled in logic
    const { data: students } = await supabase.from('students').select('id').eq('exam_id', id);
    const sIds = students.map(s => s.id);
    if(sIds.length > 0) {
        await supabase.from('results').delete().in('student_id', sIds);
        await supabase.from('students').delete().in('id', sIds);
    }
    await supabase.from('exams').delete().eq('id', id);
    fetchExams();
    showToast('Exam deleted', 'success');
}


// --- Students Logic ---
const searchInput = document.getElementById('student-search');
const filterExamSelect = document.getElementById('filter-exam');
const selectAllCheckbox = document.getElementById('select-all-students');
const bulkDeleteBtn = document.getElementById('bulk-delete-btn');
const selectedCountSpan = document.getElementById('selected-count');
let selectedStudentIds = new Set();

async function loadExamFilter() {
    const { data } = await supabase.from('exams').select('id, title').order('created_at', { ascending: false });
    filterExamSelect.innerHTML = '<option value="">All Exams</option>';
    if (data) data.forEach(exam => {
        const opt = document.createElement('option');
        opt.value = exam.id;
        opt.textContent = exam.title;
        filterExamSelect.appendChild(opt);
    });
}
filterExamSelect.addEventListener('change', () => fetchStudents(searchInput.value.trim(), filterExamSelect.value));
searchInput.addEventListener('input', (e) => fetchStudents(e.target.value.trim(), filterExamSelect.value));

async function fetchStudents(query = '', examId = '') {
    const tbody = document.getElementById('students-table-body');
    tbody.innerHTML = '<tr><td colspan="7" class="px-6 py-8 text-center text-gray-500">Loading...</td></tr>';
    selectedStudentIds.clear();
    updateBulkDeleteUI();

    let q = supabase.from('students').select('*, exams(title)');
    if (examId) q = q.eq('exam_id', examId);
    if (query) q = q.or(`name.ilike.%${query}%,roll_number.eq.${query}`);
    else q = q.order('created_at', { ascending: false }).limit(50);

    const { data, error } = await q;
    if (error || !data) { tbody.innerHTML = '<tr><td colspan="7" class="text-center p-4">No data</td></tr>'; return; }

    tbody.innerHTML = '';
    data.forEach(student => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td class="px-6 py-4"><input type="checkbox" class="student-checkbox" value="${student.id}"></td>
            <td class="px-6 py-4 font-mono">${student.roll_number}</td>
            <td class="px-6 py-4 font-medium cursor-pointer hover:text-brand-600 view-student-trigger" data-id="${student.id}">${student.name}</td>
            <td class="px-6 py-4 text-xs">${student.exams?.title || '-'}</td>
            <td class="px-6 py-4">${student.session || '-'}</td>
            <td class="px-6 py-4"><span class="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800">Active</span></td>
            <td class="px-6 py-4 text-right">
                <button class="edit-student-btn text-brand-600 mr-2" data-id="${student.id}"><i data-lucide="edit-2" class="w-4 h-4"></i></button>
                <button class="delete-student-btn text-red-600" data-id="${student.id}"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
    initIcons();
    
    document.querySelectorAll('.edit-student-btn, .view-student-trigger').forEach(btn => btn.addEventListener('click', (e) => openEditModal(e.currentTarget.dataset.id)));
    document.querySelectorAll('.delete-student-btn').forEach(btn => btn.addEventListener('click', (e) => deleteStudent(e.currentTarget.dataset.id)));
    document.querySelectorAll('.student-checkbox').forEach(cb => cb.addEventListener('change', (e) => {
        e.target.checked ? selectedStudentIds.add(e.target.value) : selectedStudentIds.delete(e.target.value);
        updateBulkDeleteUI();
    }));
}

selectAllCheckbox.addEventListener('change', (e) => {
    document.querySelectorAll('.student-checkbox').forEach(cb => {
        cb.checked = e.target.checked;
        e.target.checked ? selectedStudentIds.add(cb.value) : selectedStudentIds.delete(cb.value);
    });
    updateBulkDeleteUI();
});

function updateBulkDeleteUI() {
    selectedCountSpan.textContent = selectedStudentIds.size;
    bulkDeleteBtn.classList.toggle('hidden', selectedStudentIds.size === 0);
}

bulkDeleteBtn.addEventListener('click', async () => {
    if(!confirm(`Delete ${selectedStudentIds.size} students?`)) return;
    const ids = Array.from(selectedStudentIds);
    await supabase.from('results').delete().in('student_id', ids);
    await supabase.from('students').delete().in('id', ids);
    showToast('Deleted successfully', 'success');
    fetchStudents(searchInput.value, filterExamSelect.value);
});

async function deleteStudent(id) {
    if(!confirm('Delete student?')) return;
    await supabase.from('results').delete().eq('student_id', id);
    await supabase.from('students').delete().eq('id', id);
    showToast('Deleted', 'success');
    fetchStudents(searchInput.value, filterExamSelect.value);
}

// --- Edit Modal ---
const editModal = document.getElementById('edit-modal');
document.getElementById('close-modal-btn').addEventListener('click', () => editModal.classList.add('hidden'));
document.getElementById('cancel-edit-btn').addEventListener('click', () => editModal.classList.add('hidden'));

async function openEditModal(id) {
    const { data: s } = await supabase.from('students').select('*').eq('id', id).single();
    const { data: r } = await supabase.from('results').select('*').eq('student_id', id).maybeSingle();
    
    document.getElementById('edit-student-id').value = s.id;
    document.getElementById('edit-name').value = s.name;
    document.getElementById('edit-roll').value = s.roll_number;
    document.getElementById('edit-father').value = s.father_name || '';
    document.getElementById('edit-mother').value = s.mother_name || '';
    document.getElementById('edit-reg').value = s.reg_number || '';
    document.getElementById('edit-session').value = s.session || '';
    document.getElementById('edit-subject').value = s.subject || '';
    document.getElementById('edit-type').value = s.student_type || 'Regular';
    document.getElementById('edit-exam-code').value = s.exam_code || '';
    document.getElementById('edit-col-code').value = s.college_code || '';
    document.getElementById('edit-cen-code').value = s.center_code || '';

    document.getElementById('edit-gpa').value = r?.gpa || '';
    document.getElementById('edit-status').value = r?.status || 'Passed';
    document.getElementById('edit-grades').value = r?.course_grades ? JSON.stringify(r.course_grades, null, 2) : '[]';
    
    editModal.classList.remove('hidden');
}

document.getElementById('save-student-btn').addEventListener('click', async () => {
    const id = document.getElementById('edit-student-id').value;
    const updates = {
        name: document.getElementById('edit-name').value,
        roll_number: document.getElementById('edit-roll').value,
        father_name: document.getElementById('edit-father').value,
        mother_name: document.getElementById('edit-mother').value,
        reg_number: document.getElementById('edit-reg').value,
        session: document.getElementById('edit-session').value,
        subject: document.getElementById('edit-subject').value,
        student_type: document.getElementById('edit-type').value,
        exam_code: document.getElementById('edit-exam-code').value,
        college_code: document.getElementById('edit-col-code').value,
        center_code: document.getElementById('edit-cen-code').value,
    };

    let grades;
    try { grades = JSON.parse(document.getElementById('edit-grades').value); } catch(e) { return showToast('Invalid JSON', 'error'); }

    await supabase.from('students').update(updates).eq('id', id);
    await supabase.from('results').upsert({ 
        student_id: id, 
        gpa: document.getElementById('edit-gpa').value,
        status: document.getElementById('edit-status').value,
        course_grades: grades
    }, { onConflict: 'student_id' });

    showToast('Saved', 'success');
    editModal.classList.add('hidden');
    fetchStudents(searchInput.value, filterExamSelect.value);
});


// --- Upload Logic ---
const fileInput = document.getElementById('json-file-input');
const processBtn = document.getElementById('process-upload-btn');
const examSelect = document.getElementById('upload-exam-select');
const logs = document.getElementById('upload-logs');

async function loadExamsDropdown() {
    const { data } = await supabase.from('exams').select('id, title').order('created_at', { ascending: false });
    examSelect.innerHTML = '<option value="">-- Select an Exam --</option>';
    if (data) data.forEach(e => {
        const opt = document.createElement('option');
        opt.value = e.id;
        opt.textContent = e.title;
        examSelect.appendChild(opt);
    });
}

function log(msg) {
    const p = document.createElement('p');
    p.textContent = `> ${msg}`;
    logs.appendChild(p);
    logs.scrollTop = logs.scrollHeight;
}

fileInput.addEventListener('change', (e) => {
    if(e.target.files[0]) {
        processBtn.disabled = false;
        log(`Selected: ${e.target.files[0].name}`);
    }
});

processBtn.addEventListener('click', () => {
    if(!examSelect.value) return showToast('Select exam first', 'error');
    processBtn.disabled = true;
    const reader = new FileReader();
    reader.onload = async (e) => {
        try {
            const json = JSON.parse(e.target.result);
            log(`Found ${json.length} records`);
            for(const item of json) {
                log(`Processing ${item.roll_number}...`);
                const { data: s, error: sErr } = await supabase.from('students').upsert({
                    roll_number: item.roll_number,
                    name: item.name,
                    father_name: item.father_name,
                    mother_name: item.mother_name,
                    college: item.college,
                    college_code: item.college_code,
                    exam_center: item.exam_center,
                    center_code: item.center_code,
                    exam_code: item.exam_code,
                    session: item.session,
                    subject: item.subject,
                    reg_number: item.reg_number,
                    student_type: item.student_type,
                    exam_id: examSelect.value
                }, { onConflict: 'roll_number' }).select().single();
                
                if(sErr) { log(`Error: ${sErr.message}`); continue; }
                
                if(item.results) {
                    await supabase.from('results').upsert({
                        student_id: s.id,
                        gpa: item.results.gpa,
                        status: item.results.status,
                        course_grades: item.results.course_grades
                    }, { onConflict: 'student_id' });
                }
            }
            log('Done!');
            showToast('Upload complete', 'success');
        } catch(err) { log(err.message); }
        processBtn.disabled = false;
    };
    reader.readAsText(fileInput.files[0]);
});
