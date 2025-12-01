import { initIcons, showToast } from './utils.js';
import { supabase } from './supabase.js';

// Initialize Icons
initIcons();

// State
let currentMode = 'result'; // 'result' or 'admit'
let currentRoll = '';
let universitySettings = null;

// DOM Elements
const tabResult = document.getElementById('tab-result');
const tabAdmit = document.getElementById('tab-admit');
const searchForm = document.getElementById('search-form');
const resultContainer = document.getElementById('result-container');
const admitContainer = document.getElementById('admit-container');
const btnLoader = document.getElementById('btn-loader');
const btnText = document.getElementById('btn-text');
const rollInput = document.getElementById('roll-number');

// Load Settings on Init
async function loadSettings() {
    const { data, error } = await supabase.from('university_settings').select('*').single();
    if (data) {
        universitySettings = data;
        // Apply to Result Sheet
        document.getElementById('res-uni-name').textContent = data.uni_name;
        document.getElementById('res-logo').src = data.logo_url;
        document.getElementById('res-controller-name').textContent = `(${data.controller_name})`;
    }
}
loadSettings();

// Tab Switching Logic
function switchTab(mode) {
  currentMode = mode;
  resultContainer.classList.add('hidden');
  admitContainer.classList.add('hidden');
  
  if (mode === 'result') {
    tabResult.className = 'active-tab px-6 py-2 rounded-full bg-brand-600 text-white font-medium transition-all shadow-md';
    tabAdmit.className = 'px-6 py-2 rounded-full bg-gray-200 text-gray-600 hover:bg-gray-300 font-medium transition-all';
  } else {
    tabAdmit.className = 'active-tab px-6 py-2 rounded-full bg-brand-600 text-white font-medium transition-all shadow-md';
    tabResult.className = 'px-6 py-2 rounded-full bg-gray-200 text-gray-600 hover:bg-gray-300 font-medium transition-all';
  }
}

tabResult.addEventListener('click', () => switchTab('result'));
tabAdmit.addEventListener('click', () => switchTab('admit'));

// Search Logic
searchForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const roll = rollInput.value.trim();
  
  if (!roll) {
    showToast('Please enter a roll number', 'error');
    return;
  }

  currentRoll = roll;
  
  // UI Loading State
  btnText.classList.add('hidden');
  btnLoader.classList.remove('hidden');
  resultContainer.classList.add('hidden');
  admitContainer.classList.add('hidden');

  try {
    // 1. Fetch Student Basic Info + Exam Title + Exam Details (Subjects/Courses)
    const { data: student, error: studentError } = await supabase
      .from('students')
      .select('*, exams(title, year, details)')
      .eq('roll_number', roll)
      .single();

    if (studentError || !student) {
      throw new Error('Student not found with this roll number.');
    }

    if (currentMode === 'result') {
      // 2. Fetch Result Data
      const { data: result, error: resultError } = await supabase
        .from('results')
        .select('*')
        .eq('student_id', student.id)
        .single();

      if (resultError || !result) {
        throw new Error('Results not yet published for this student.');
      }

      // Render Result
      renderResult(student, result);
      resultContainer.classList.remove('hidden');
      
    } else {
      // 3. Fetch Admit Card Data
      renderAdmitCard(student);
      admitContainer.classList.remove('hidden');
    }
    
    // Clear input after successful search
    rollInput.value = '';

    // Scroll to result
    setTimeout(() => {
        const target = currentMode === 'result' ? resultContainer : admitContainer;
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);

  } catch (err) {
    console.error(err);
    showToast(err.message, 'error');
  } finally {
    btnText.classList.remove('hidden');
    btnLoader.classList.add('hidden');
  }
});

function renderResult(student, result) {
  // Dynamic Exam Title from Linked Exam
  if (student.exams && student.exams.title) {
    document.getElementById('exam-title').textContent = student.exams.title;
  }

  // Basic Info
  document.getElementById('res-name').textContent = student.name;
  document.getElementById('res-college').textContent = student.college || 'N/A';
  document.getElementById('res-roll').textContent = student.roll_number;
  document.getElementById('res-reg').textContent = student.reg_number || 'N/A';
  document.getElementById('res-session').textContent = student.session || 'N/A';
  document.getElementById('res-type').textContent = student.student_type || 'Regular';
  document.getElementById('res-subject').textContent = student.subject || 'General';
  document.getElementById('res-year').textContent = student.exams?.year || student.exam_year || '2020';
  document.getElementById('res-result').textContent = result.gpa ? `GPA: ${result.gpa}` : (result.status || 'Passed');

  // Grades Table
  const tbody = document.getElementById('grades-body');
  tbody.innerHTML = '';
  
  let grades = result.course_grades || []; 
  
  // --- SMART MERGE LOGIC ---
  if (student.exams && student.exams.details && student.exams.details.subjects) {
    const subjects = student.exams.details.subjects;
    const subjectDef = subjects.find(s => s.name.toLowerCase() === (student.subject || '').toLowerCase());
    
    if (subjectDef && subjectDef.courses) {
      grades = grades.map(gradeItem => {
        const officialCourse = subjectDef.courses.find(c => c.code === gradeItem.code);
        if (officialCourse) {
          return {
            ...gradeItem,
            title: officialCourse.title,
            credit: officialCourse.credit
          };
        }
        return gradeItem;
      });
    }
  }

  if (grades.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="p-4 text-gray-500">No course details available.</td></tr>';
  } else {
    grades.forEach(grade => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="border border-gray-300 p-2">${grade.code}</td>
        <td class="border border-gray-300 p-2 text-left">${grade.title || 'Unknown Course'}</td>
        <td class="border border-gray-300 p-2">${grade.credit || '-'}</td>
        <td class="border border-gray-300 p-2 font-bold">${grade.grade}</td>
      `;
      tbody.appendChild(tr);
    });
  }
}

function renderAdmitCard(student) {
    // Settings Injection
    if (universitySettings) {
        document.getElementById('admit-uni-name').textContent = universitySettings.uni_name;
        document.getElementById('admit-uni-sub').textContent = universitySettings.uni_sub_header;
        document.getElementById('admit-card-title').textContent = universitySettings.admit_title;
        document.getElementById('admit-watermark').src = universitySettings.logo_url;
        document.getElementById('admit-principal-sign').textContent = universitySettings.principal_sign_placeholder;
        
        if (universitySettings.controller_sign_url) {
            const signImg = document.getElementById('admit-controller-sign');
            signImg.src = universitySettings.controller_sign_url;
            signImg.classList.remove('hidden');
        }
    }

    // QR Code
    document.getElementById('admit-qr').src = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${student.roll_number}`;
    
    // Photo
    if (student.photo_url) {
        document.getElementById('admit-photo').src = student.photo_url;
    }

    // Text Data
    document.getElementById('admit-exam-title').textContent = student.exams?.title || 'Examination';
    document.getElementById('admit-exam-code').textContent = student.exam_code || 'N/A';
    document.getElementById('admit-roll').textContent = student.roll_number;
    document.getElementById('admit-subject-full').textContent = student.subject || 'N/A'; 
    document.getElementById('admit-reg').textContent = student.reg_number || 'N/A';
    document.getElementById('admit-name').textContent = student.name;
    document.getElementById('admit-session').textContent = student.session || 'N/A';
    document.getElementById('admit-father').textContent = student.father_name || 'N/A';
    document.getElementById('admit-type').textContent = student.student_type || 'Regular';
    document.getElementById('admit-mother').textContent = student.mother_name || 'N/A';
    
    // College & Center
    const colCode = student.college_code ? `[${student.college_code}] ` : '';
    document.getElementById('admit-college-full').textContent = `${colCode}${student.college || 'N/A'}`;
    
    const cenCode = student.center_code ? `[${student.center_code}] ` : '';
    document.getElementById('admit-center-full').textContent = `${cenCode}${student.exam_center || 'N/A'}`;

    // Subjects List Logic
    const col1 = document.getElementById('admit-subjects-col1');
    const col2 = document.getElementById('admit-subjects-col2');
    col1.innerHTML = '';
    col2.innerHTML = '';

    // Try to get subjects from Exam Definition
    let courses = [];
    if (student.exams && student.exams.details && student.exams.details.subjects) {
        const subjectDef = student.exams.details.subjects.find(s => s.name.toLowerCase() === (student.subject || '').toLowerCase());
        if (subjectDef) {
            courses = subjectDef.courses;
        }
    }

    // Render Courses
    courses.forEach((course, index) => {
        const div = document.createElement('div');
        div.className = 'flex gap-2 mb-1';
        div.innerHTML = `<span class="font-bold w-16 shrink-0">${course.code}</span> <span>${course.title}</span>`;
        
        if (index % 2 === 0) {
            col1.appendChild(div);
        } else {
            col2.appendChild(div);
        }
    });

    if (courses.length === 0) {
        col1.innerHTML = '<div class="text-gray-500 italic">Subject details not found in exam definition.</div>';
    }
}

// PDF Download Logic
function downloadPDF(elementId, filename) {
    const element = document.getElementById(elementId);
    const opt = {
      margin:       0.2,
      filename:     filename,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true, allowTaint: true }, // CRITICAL FIX FOR IMAGES
      jsPDF:        { unit: 'in', format: 'a4', orientation: 'portrait' }
    };
    
    showToast('Generating PDF...', 'info');
    
    html2pdf().set(opt).from(element).save().then(() => {
        showToast('Download started!', 'success');
    }).catch(err => {
        console.error(err);
        showToast('Error generating PDF', 'error');
    });
}

document.getElementById('download-result-btn').addEventListener('click', () => {
    downloadPDF('printable-area', `Result_${currentRoll}.pdf`);
});

document.getElementById('download-admit-btn').addEventListener('click', () => {
    downloadPDF('printable-admit', `AdmitCard_${currentRoll}.pdf`);
});
