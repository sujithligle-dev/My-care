document.addEventListener("DOMContentLoaded", () => {

  /* ---------- Screen Navigation ---------- */

  function showLay(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
    if (id === 'lay4') protectDashboard();
  }

  // navigation via data-show attributes
  document.addEventListener('click', function (e) {
    const target = e.target;
    if (target.dataset && target.dataset.show) {
      showLay(target.dataset.show);
    }
  });

  /* ---------- Registration & Login ---------- */

  const regForm = document.getElementById('regForm');
  const loginForm = document.getElementById('loginForm');

  function validatePassword(pw) {
    if (typeof pw !== 'string') return false;
    if (pw.length < 8) return false;
    if (!/[a-z]/.test(pw)) return false;
    if (!/[A-Z]/.test(pw)) return false;
    if (!/[0-9]/.test(pw)) return false;
    if (!/[^A-Za-z0-9]/.test(pw)) return false;
    return true;
  }

  function isStrictStepSequence(digits, step) {
    if (!digits) return false;
    if (digits.length < 2) return false;
    for (let i = 1; i < digits.length; i++) {
      const prev = Number(digits[i - 1]);
      const cur = Number(digits[i]);
      if (cur - prev !== step) return false;
    }
    return true;
  }

  function finalizeRegistration(user) {
    localStorage.setItem('mycareUser', JSON.stringify(user));
    alert('Registered successfully.');
    showLay('lay7'); // go directly to login page
  }

  regForm && regForm.addEventListener('submit', function (ev) {
    ev.preventDefault();
    const form = new FormData(regForm);
    const name = (form.get('name') || '').trim();
    const role = form.get('role') || '';
    const id = (form.get('id') || '').trim();
    const age = Number(form.get('age'));
    const password = form.get('password') || '';

    if (!name) { alert('Enter name'); return; }
    if (!(role === 'Doctor' || role === 'Nurse')) { alert('Role must be Doctor or Nurse'); return; }
    if (!/^\d+$/.test(id)) { alert('ID must contain only numbers'); return; }
    if (isStrictStepSequence(id, 1) || isStrictStepSequence(id, -1)) {
      alert('ID must not be strictly increasing or decreasing (e.g. 1234 or 4321).');
      return;
    }
    if (!Number.isFinite(age) || age < 1) { alert('Age must be a positive number (>=1)'); return; }
    if (!validatePassword(password)) {
      alert('Password must be at least 8 characters and include lowercase, uppercase, number, and special character.');
      return;
    }

    const user = { name, role, id, age, password };

    const photoFile = form.get('photo');
    if (photoFile && photoFile.size) {
      const reader = new FileReader();
      reader.onload = () => {
        user.photo = reader.result;
        finalizeRegistration(user);
      };
      reader.readAsDataURL(photoFile);
    } else {
      finalizeRegistration(user);
    }
  });

  loginForm && loginForm.addEventListener('submit', function (ev) {
    ev.preventDefault();
    const form = new FormData(loginForm);
    const id = (form.get('loginId') || '').trim();
    const password = form.get('password') || '';
    const stored = JSON.parse(localStorage.getItem('mycareUser') || 'null');
    if (!stored) { alert('No registered user. Register first.'); return; }
    if (stored.id !== id) { alert('ID not recognized.'); return; }
    if (stored.password !== password) { alert('Password incorrect.'); return; }
    localStorage.setItem('loggedIn', 'true');
    fillProfile(stored);
    ensureUserShift(stored);
    renderShiftTable();
    alert('Login successful.');
    showLay('lay4');
  });

  function protectDashboard() {
    if (localStorage.getItem('loggedIn') !== 'true') {
      showLay('lay7');
    }
  }

  /* ---------- Profile Fill ---------- */

  function fillProfile(user) {
    if (!user) return;
    document.getElementById('profileName').textContent = 'Name: ' + (user.name || '—');
    document.getElementById('profileRole').textContent = 'Role: ' + (user.role || '—');
    document.getElementById('profileId').textContent = 'ID: ' + (user.id || '—');
    document.getElementById('profileAge').textContent = 'Age: ' + (user.age || '—');
    const img = document.getElementById('profilePic');
    if (user.photo) {
      img.src = user.photo;
      img.style.display = 'block';
    } else img.style.display = 'none';
  }

  const storedUser = JSON.parse(localStorage.getItem('mycareUser') || 'null');
  if (storedUser) fillProfile(storedUser);

  /* ---------- Settings Button ---------- */

  const settingsBtn = document.getElementById('settingsBtn');
  const settingsArea = document.getElementById('settingsArea');
  const appInfoBtn = document.getElementById('appInfoBtn');
  const logoutBtn = document.getElementById('logoutBtn');

  if (settingsBtn && settingsArea) {
    settingsBtn.addEventListener('click', () => {
      settingsArea.style.display =
        settingsArea.style.display === 'block' ? 'none' : 'block';
    });
  }

  appInfoBtn?.addEventListener('click', () => {
    alert('MyCare v1 (demo).');
  });

  logoutBtn?.addEventListener('click', () => {
    localStorage.removeItem('loggedIn');
    alert('Logged out.');
    showLay('lay7');
  });

  /* ---------- User Data: Profile / Shift ---------- */

  const userDataBtn = document.getElementById('userDataBtn');
  userDataBtn?.addEventListener('click', () => showLay('layUserData'));

  document.getElementById('profileBtn')?.addEventListener('click', () => {
    fillProfile(JSON.parse(localStorage.getItem('mycareUser') || '{}'));
    showLay('lay5');
  });

  document.getElementById('shiftBtn')?.addEventListener('click', () => showLay('lay6'));

  /* ---------- Shift Timings (Name, Role, Timings + Change) ---------- */

  let shifts = JSON.parse(localStorage.getItem('mycareShifts') || '{}');

  function ensureUserShift(user) {
    if (!user || !user.id) return;
    if (!shifts[user.id]) {
      shifts[user.id] = {
        id: user.id,
        name: user.name,
        role: user.role,
        start: '09:00',
        end: '17:00'
      };
      localStorage.setItem('mycareShifts', JSON.stringify(shifts));
    }
  }

  function renderShiftTable() {
    shifts = JSON.parse(localStorage.getItem('mycareShifts') || '{}');
    const tbody = document.getElementById('shiftBody');
    const changeRoleSelect = document.getElementById('changeRole');
    if (!tbody) return;

    tbody.innerHTML = '';
    if (changeRoleSelect) {
      changeRoleSelect.innerHTML = '<option value="">--Select role--</option>';
    }

    Object.values(shifts).forEach(shift => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${shift.role || '—'}</td>
        <td>${shift.name || '—'}</td>
        <td>${shift.start || '—'}</td>
        <td>${shift.end || '—'}</td>
      `;
      tbody.appendChild(tr);

      if (changeRoleSelect) {
        const opt = document.createElement('option');
        opt.value = shift.id;
        opt.textContent = `${shift.role} - ${shift.name}`;
        changeRoleSelect.appendChild(opt);
      }
    });
  }

  // Initialize shifts for stored user (if any)
  if (storedUser) {
    ensureUserShift(storedUser);
  }
  renderShiftTable();

  const changeShiftBtn = document.getElementById('changeShiftBtn');
  const changeShiftArea = document.getElementById('changeShiftArea');
  const saveShiftChange = document.getElementById('saveShiftChange');
  const cancelShiftChange = document.getElementById('cancelShiftChange');
  const shiftReasonInput = document.getElementById('shiftReason');
  const changeRoleSelect = document.getElementById('changeRole');
  const newStartInput = document.getElementById('newStart');
  const newEndInput = document.getElementById('newEnd');

  changeShiftBtn?.addEventListener('click', () => {
    if (changeShiftArea) changeShiftArea.style.display = 'block';
  });

  cancelShiftChange?.addEventListener('click', () => {
    if (changeShiftArea) changeShiftArea.style.display = 'none';
    if (shiftReasonInput) shiftReasonInput.value = '';
    if (newStartInput) newStartInput.value = '';
    if (newEndInput) newEndInput.value = '';
    if (changeRoleSelect) changeRoleSelect.value = '';
  });

  saveShiftChange?.addEventListener('click', () => {
    const reason = (shiftReasonInput?.value || '').trim().toLowerCase();
    const selectedId = changeRoleSelect?.value || '';
    const newStart = newStartInput?.value || '';
    const newEnd = newEndInput?.value || '';

    if (!reason) {
      alert('Please enter a reason.');
      return;
    }

    // must be health issues or functions (accepts any text containing "health" or "function")
    if (!(reason.includes('health') || reason.includes('function'))) {
      alert('Reason must be related to health issues or functions.');
      return;
    }

    if (!selectedId) {
      alert('Please choose a role.');
      return;
    }

    if (!newStart || !newEnd) {
      alert('Please enter both new start and end times.');
      return;
    }

    shifts[selectedId] = {
      ...(shifts[selectedId] || {}),
      start: newStart,
      end: newEnd
    };

    localStorage.setItem('mycareShifts', JSON.stringify(shifts));
    renderShiftTable();
    alert('Shift timing updated successfully.');

    if (changeShiftArea) changeShiftArea.style.display = 'none';
    if (shiftReasonInput) shiftReasonInput.value = '';
    if (newStartInput) newStartInput.value = '';
    if (newEndInput) newEndInput.value = '';
    if (changeRoleSelect) changeRoleSelect.value = '';
  });

  /* ---------- Patients & Beds ---------- */

  let patients = JSON.parse(localStorage.getItem('mycarePatients') || '{}');

  const patientForm = document.getElementById('patientForm');
  const pPhoto = document.getElementById('pPhoto');
  const pPreview = document.getElementById('pPreview');

  patientForm?.addEventListener('submit', function (ev) {
    ev.preventDefault();
    const f = new FormData(patientForm);
    const pName = (f.get('pName') || '').trim();
    const pId = (f.get('pId') || '').trim();
    const mobile = (f.get('mobile') || '').trim();
    const gmobile = (f.get('gmobile') || '').trim();
    const age = Number(f.get('page'));
    let bedNo = (f.get('bedNo') || '').trim();

    if (!pName) { alert('Patient name required'); return; }
    if (!Number.isFinite(age) || age < 1) { alert('Age must be >=1'); return; }
    if (bedNo === '') bedNo = 'unassigned';

    const rec = { name: pName, id: pId, mobile, gmobile, age, bedNo };

    const photoFile = f.get('pPhoto');
    if (photoFile && photoFile.size) {
      const reader = new FileReader();
      reader.onload = () => { rec.photo = reader.result; savePatient(rec); };
      reader.readAsDataURL(photoFile);
    } else savePatient(rec);
  });

  function savePatient(rec) {
    patients[rec.bedNo] = rec;
    localStorage.setItem('mycarePatients', JSON.stringify(patients));
    renderBeds();
    alert('Patient saved.');
    showLay('lay4');
    if (patientForm) patientForm.reset();
    if (pPreview) pPreview.innerHTML = '';
  }

  pPhoto?.addEventListener('change', function () {
    const file = pPhoto.files[0];
    if (!file) { if (pPreview) pPreview.innerHTML = ''; return; }
    const r = new FileReader();
    r.onload = () => {
      if (pPreview) {
        pPreview.innerHTML = `<img src="${r.result}" style="max-width:100%;border-radius:8px"/>`;
      }
    };
    r.readAsDataURL(file);
  });

  function renderBeds() {
    patients = JSON.parse(localStorage.getItem('mycarePatients') || '{}');
    const grid = document.getElementById('bedsGrid');
    if (!grid) return;
    grid.innerHTML = '';
    for (let i = 1; i <= 12; i++) {
      const key = String(i);
      const occupied = !!patients[key];
      const div = document.createElement('div');
      div.className = 'bed ' + (occupied ? 'occupied' : 'available');
      div.textContent = 'Bed ' + i + (occupied ? ' • Occupied' : ' • Available');
      div.dataset.bedNo = key;
      div.addEventListener('click', () => openBedDetail(key));
      grid.appendChild(div);
    }
  }

  /* ---------- UPDATED: Bed Detail + Discharge ---------- */

  function openBedDetail(bedNo) {
    patients = JSON.parse(localStorage.getItem('mycarePatients') || '{}');
    const rec = patients[bedNo];

    document.getElementById('bd_bedno').textContent = 'Bed No: ' + bedNo;
    document.getElementById('bd_patient').textContent = 'Patient: ' + (rec?.name || '—');
    document.getElementById('bd_id').textContent = 'Patient ID: ' + (rec?.id || '—');
    document.getElementById('bd_age').textContent = 'Age: ' + (rec?.age || '—');
    document.getElementById('bd_mobile').textContent = 'Mobile: ' + (rec?.mobile || '—');

    const dischargeArea = document.getElementById('dischargeBtnArea');
    dischargeArea.innerHTML = ''; // clear any existing button

    if (rec) { // only show button if bed is occupied
      const dischargeBtn = document.createElement('button');
      dischargeBtn.id = 'dischargeBtn';
      dischargeBtn.className = 'btn outline';
      dischargeBtn.textContent = 'Discharge Patient';
      dischargeArea.appendChild(dischargeBtn);

      dischargeBtn.addEventListener('click', () => {
        delete patients[bedNo];
        localStorage.setItem('mycarePatients', JSON.stringify(patients));
        alert('Patient discharged. Bed now available.');
        renderBeds();      // refresh grid so bed becomes Available
        showLay('lay9');   // back to Beds screen
      });
    }

    showLay('lay10');
  }

  renderBeds();

  /* ---------- Edit Profile (pre-fill registration form) ---------- */

  document.getElementById('editProfileBtn')?.addEventListener('click', () => {
    const u = JSON.parse(localStorage.getItem('mycareUser') || '{}');
    const form = document.getElementById('regForm');
    if (form && form.elements) {
      form.elements['name'].value = u.name || '';
      form.elements['role'].value = u.role || '';
      form.elements['id'].value = u.id || '';
      form.elements['age'].value = u.age || '';
    }
    showLay('lay3');
  });

});