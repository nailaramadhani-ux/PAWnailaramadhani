(() => {
    'use strict';

    const STORAGE_KEY = 'nailalog_tasks_v1';
    const ADMIN_SESSION_KEY = 'nailalog_admin_session';
    const ADMIN_PASSWORD = 'naila123';
    const MAX_FILE_BYTES = 2 * 1024 * 1024;

    const INITIAL_TASKS = [
        {
            id: 'task-pertemuan-2',
            meeting: 2,
            title: 'Membuat Halaman Profil Diri',
            description: 'Halaman web profil diri mahasiswa dan daftar mata kuliah semester 5 menggunakan HTML dan CSS.',
            status: 'done',
            method: 'link',
            url: './profil/index.html',
            fileName: '',
            fileData: ''
        },
        {
            id: 'task-pertemuan-6',
            meeting: 6,
            title: 'Membuat aplikasi web sederhana',
            description: 'aplikasi web sederhana untuk mengelola daftar tugas kuliah',
            status: 'done',
            method: 'link',
            url: 'https://paw-naila-r.vercel.app/',
            fileName: '',
            fileData: ''
        },
        {
            id: 'task-pertemuan-7',
            meeting: 7,
            title: 'Membuat aplikasi web sederhana menggunakan React',
            description: 'Tema : Dashboard tugas kuliah',
            status: 'done',
            method: 'link',
            url: 'https://dashboard-tugas-sage.vercel.app/',
            fileName: '',
            fileData: ''
        },
        {
            id: 'task-pertemuan-8',
            meeting: 8,
            title: 'Membuat aplikasi web sederhana menggunakan React',
            description: 'Tema : Daftar film',
            status: 'done',
            method: 'link',
            url: 'https://screenly-green.vercel.app/',
            fileName: '',
            fileData: ''
        }
    ];

    const state = {
        tasks: [],
        filter: 'all',
        isAdmin: false,
        pendingDeleteId: null
    };

    const el = {
        btnOpenLogin: document.getElementById('btn-open-login'),
        btnOpenAdd: document.getElementById('btn-open-add'),
        btnLogout: document.getElementById('btn-logout'),
        adminIndicator: document.getElementById('admin-indicator'),

        filterButtons: document.querySelectorAll('.filter-btn'),
        countAll: document.getElementById('count-all'),
        countDone: document.getElementById('count-done'),
        countPending: document.getElementById('count-pending'),

        taskGrid: document.getElementById('task-grid'),
        emptyState: document.getElementById('empty-state'),
        emptyTitle: document.getElementById('empty-title'),
        emptyDesc: document.getElementById('empty-desc'),

        modalLogin: document.getElementById('modal-login'),
        formLogin: document.getElementById('form-login'),
        inputPassword: document.getElementById('admin-password'),
        btnTogglePassword: document.getElementById('btn-toggle-password'),
        iconEyeShow: document.getElementById('icon-eye-show'),
        iconEyeHide: document.getElementById('icon-eye-hide'),
        loginError: document.getElementById('login-error'),
        btnCancelLogin: document.getElementById('btn-cancel-login'),

        modalAddTask: document.getElementById('modal-add-task'),
        formAddTask: document.getElementById('form-add-task'),
        inputMeeting: document.getElementById('task-meeting'),
        inputStatus: document.getElementById('task-status'),
        inputTitle: document.getElementById('task-title'),
        inputDesc: document.getElementById('task-desc'),
        methodRadios: document.querySelectorAll('input[name="submission-method"]'),
        methodUrlGroup: document.getElementById('method-url-group'),
        taskUrlLabel: document.getElementById('task-url-label'),
        inputUrl: document.getElementById('task-url'),
        methodFileGroup: document.getElementById('method-file-group'),
        inputFile: document.getElementById('task-file'),
        fileHelper: document.getElementById('file-helper'),
        addTaskError: document.getElementById('add-task-error'),
        btnCancelAdd: document.getElementById('btn-cancel-add'),

        modalDelete: document.getElementById('modal-delete'),
        deleteTaskName: document.getElementById('delete-task-name'),
        btnCancelDelete: document.getElementById('btn-cancel-delete'),
        btnConfirmDelete: document.getElementById('btn-confirm-delete'),

        toastContainer: document.getElementById('toast-container')
    };

    function loadTasks() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw === null) {
                const seeded = INITIAL_TASKS.map(item => ({ ...item }));
                saveTasks(seeded);
                return seeded;
            }
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) {
                throw new Error('Invalid task storage format');
            }
            const existingIds = new Set(parsed.map(item => item.id));
            const merged = [...parsed];
            INITIAL_TASKS.forEach(item => {
                if (!existingIds.has(item.id)) {
                    merged.push({ ...item });
                }
            });
            saveTasks(merged);
            return merged;
        } catch {
            const fallback = INITIAL_TASKS.map(item => ({ ...item }));
            saveTasks(fallback);
            return fallback;
        }
    }

    function saveTasks(tasks) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
            return true;
        } catch {
            showToast('Gagal menyimpan ke penyimpanan lokal (ukuran data terlalu besar).', true);
            return false;
        }
    }

    function loadAdminSession() {
        try {
            return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
        } catch {
            return false;
        }
    }

    function saveAdminSession(active) {
        try {
            if (active) {
                sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
            } else {
                sessionStorage.removeItem(ADMIN_SESSION_KEY);
            }
        } catch {
        }
    }

    function showToast(message, isError = false) {
        const toast = document.createElement('div');
        toast.className = isError ? 'toast toast-error' : 'toast';
        toast.textContent = message;
        el.toastContainer.appendChild(toast);

        setTimeout(() => {
            toast.remove();
        }, 3000);
    }

    function isSafeUrl(url) {
        if (!url) return false;
        return url.startsWith('./') || url.startsWith('../') || url.startsWith('/') || /^https?:\/\//i.test(url);
    }

    function getMethodLabel(task) {
        if (task.method === 'github') return 'Repositori GitHub';
        if (task.method === 'file') {
            return task.fileName ? `Dokumen: ${task.fileName}` : 'File Dokumen';
        }
        return 'Tautan Web';
    }

    function renderAdminUI() {
        el.btnOpenLogin.classList.toggle('hidden', state.isAdmin);
        el.btnOpenAdd.classList.toggle('hidden', !state.isAdmin);
        el.btnLogout.classList.toggle('hidden', !state.isAdmin);
        el.adminIndicator.classList.toggle('hidden', !state.isAdmin);
    }

    function updateFilterCounts() {
        const total = state.tasks.length;
        const doneCount = state.tasks.filter(t => t.status === 'done').length;
        const pendingCount = total - doneCount;

        el.countAll.textContent = String(total);
        el.countDone.textContent = String(doneCount);
        el.countPending.textContent = String(pendingCount);

        el.filterButtons.forEach(btn => {
            const isActive = btn.dataset.filter === state.filter;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
        });
    }

    function getFilteredTasks() {
        const sorted = [...state.tasks].sort((a, b) => Number(a.meeting) - Number(b.meeting));
        if (state.filter === 'done') {
            return sorted.filter(t => t.status === 'done');
        }
        if (state.filter === 'pending') {
            return sorted.filter(t => t.status !== 'done');
        }
        return sorted;
    }

    function createOpenAction(task) {
        if (task.method === 'file') {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'btn btn-primary btn-sm';
            btn.textContent = 'Buka Tugas';
            btn.addEventListener('click', () => {
                if (!task.fileData) {
                    showToast('File dokumen tidak tersedia.', true);
                    return;
                }
                const link = document.createElement('a');
                link.href = task.fileData;
                link.download = task.fileName || 'dokumen-tugas';
                document.body.appendChild(link);
                link.click();
                link.remove();
            });
            return btn;
        }

        if (isSafeUrl(task.url)) {
            const anchor = document.createElement('a');
            anchor.className = 'btn btn-primary btn-sm';
            anchor.href = task.url;
            anchor.textContent = 'Buka Tugas';
            if (/^https?:\/\//i.test(task.url)) {
                anchor.target = '_blank';
                anchor.rel = 'noopener noreferrer';
            }
            return anchor;
        }

        const disabledBtn = document.createElement('button');
        disabledBtn.type = 'button';
        disabledBtn.className = 'btn btn-secondary btn-sm';
        disabledBtn.textContent = 'Belum Ada Tautan';
        disabledBtn.disabled = true;
        return disabledBtn;
    }

    function renderTasks() {
        updateFilterCounts();
        const filtered = getFilteredTasks();
        el.taskGrid.innerHTML = '';

        if (filtered.length === 0) {
            el.taskGrid.classList.add('hidden');
            el.emptyState.classList.remove('hidden');

            if (state.filter === 'done') {
                el.emptyTitle.textContent = 'Belum ada tugas yang selesai';
                el.emptyDesc.textContent = 'Tugas dengan status selesai akan muncul di sini.';
            } else if (state.filter === 'pending') {
                el.emptyTitle.textContent = 'Tidak ada tugas yang tertunda';
                el.emptyDesc.textContent = 'Semua tugas sudah ditandai selesai.';
            } else {
                el.emptyTitle.textContent = 'Belum ada daftar tugas';
                el.emptyDesc.textContent = 'Masuk sebagai admin untuk menambahkan tugas baru.';
            }
            return;
        }

        el.emptyState.classList.add('hidden');
        el.taskGrid.classList.remove('hidden');

        const fragment = document.createDocumentFragment();

        filtered.forEach(task => {
            const card = document.createElement('article');
            card.className = 'task-card';

            const top = document.createElement('div');
            top.className = 'task-card-top';

            const meeting = document.createElement('span');
            meeting.className = 'task-meeting';
            meeting.textContent = `Pertemuan ${task.meeting}`;

            const statusBadge = document.createElement('span');
            const isDone = task.status === 'done';
            statusBadge.className = `task-status ${isDone ? 'done' : 'pending'}`;
            statusBadge.textContent = isDone ? 'Selesai' : 'Belum';

            top.append(meeting, statusBadge);

            const body = document.createElement('div');
            body.className = 'task-card-body';

            const title = document.createElement('h3');
            title.className = 'task-title';
            title.textContent = task.title;

            const desc = document.createElement('p');
            desc.className = 'task-desc';
            desc.textContent = task.description;

            const methodMeta = document.createElement('p');
            methodMeta.className = 'task-method-meta';
            methodMeta.textContent = `Metode: ${getMethodLabel(task)}`;

            body.append(title, desc, methodMeta);

            const actions = document.createElement('div');
            actions.className = 'task-card-actions';
            actions.appendChild(createOpenAction(task));

            if (state.isAdmin) {
                const adminActions = document.createElement('div');
                adminActions.className = 'task-admin-actions';

                const toggleBtn = document.createElement('button');
                toggleBtn.type = 'button';
                toggleBtn.className = 'btn btn-secondary btn-sm';
                toggleBtn.textContent = isDone ? 'Belum' : 'Selesai';
                toggleBtn.title = isDone ? 'Ubah status ke belum' : 'Tandai selesai';
                toggleBtn.addEventListener('click', () => toggleTaskStatus(task.id));

                const deleteBtn = document.createElement('button');
                deleteBtn.type = 'button';
                deleteBtn.className = 'btn btn-danger btn-sm';
                deleteBtn.textContent = 'Hapus';
                deleteBtn.addEventListener('click', () => openDeleteModal(task.id));

                adminActions.append(toggleBtn, deleteBtn);
                actions.appendChild(adminActions);
            }

            card.append(top, body, actions);
            fragment.appendChild(card);
        });

        el.taskGrid.appendChild(fragment);
    }

    function toggleTaskStatus(taskId) {
        const target = state.tasks.find(t => t.id === taskId);
        if (!target) return;

        target.status = target.status === 'done' ? 'pending' : 'done';
        if (saveTasks(state.tasks)) {
            renderTasks();
            showToast(
                target.status === 'done'
                    ? 'Tugas ditandai selesai.'
                    : 'Status tugas diubah ke belum dikerjakan.'
            );
        }
    }

    function openModal(backdrop) {
        backdrop.classList.remove('hidden');
    }

    function closeModal(backdrop) {
        backdrop.classList.add('hidden');
    }

    function openLoginModal() {
        el.formLogin.reset();
        el.loginError.classList.add('hidden');
        setPasswordVisibility(false);
        openModal(el.modalLogin);
        el.inputPassword.focus();
    }

    function setPasswordVisibility(visible) {
        el.inputPassword.type = visible ? 'text' : 'password';
        el.btnTogglePassword.setAttribute('aria-pressed', visible ? 'true' : 'false');
        el.btnTogglePassword.setAttribute('aria-label', visible ? 'Sembunyikan password' : 'Lihat password');
        el.iconEyeShow.classList.toggle('hidden', visible);
        el.iconEyeHide.classList.toggle('hidden', !visible);
    }

    function getSelectedMethod() {
        const checked = document.querySelector('input[name="submission-method"]:checked');
        return checked ? checked.value : 'link';
    }

    function syncMethodFields() {
        const method = getSelectedMethod();
        const isFile = method === 'file';

        el.methodUrlGroup.classList.toggle('hidden', isFile);
        el.methodFileGroup.classList.toggle('hidden', !isFile);

        if (method === 'github') {
            el.taskUrlLabel.textContent = 'URL Repositori GitHub';
            el.inputUrl.placeholder = 'https://github.com/username/repositori';
        } else {
            el.taskUrlLabel.textContent = 'Tautan Tugas (URL)';
            el.inputUrl.placeholder = 'https://contoh.com/tugas';
        }
    }

    function openAddTaskModal() {
        el.formAddTask.reset();
        el.addTaskError.classList.add('hidden');
        el.addTaskError.textContent = '';
        el.fileHelper.textContent = 'Format PDF, DOCX, PPTX, TXT, ZIP, HTML, atau gambar (maks. 2 MB).';
        syncMethodFields();
        openModal(el.modalAddTask);
        el.inputMeeting.focus();
    }

    function openDeleteModal(taskId) {
        const target = state.tasks.find(t => t.id === taskId);
        if (!target) return;

        state.pendingDeleteId = taskId;
        el.deleteTaskName.textContent = `Pertemuan ${target.meeting} — ${target.title}`;
        openModal(el.modalDelete);
        el.btnConfirmDelete.focus();
    }

    function showAddError(message) {
        el.addTaskError.textContent = message;
        el.addTaskError.classList.remove('hidden');
    }

    function readFileAsDataUrl(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
            reader.onerror = () => reject(new Error('Gagal membaca file.'));
            reader.readAsDataURL(file);
        });
    }

    async function handleAddTaskSubmit(event) {
        event.preventDefault();
        el.addTaskError.classList.add('hidden');

        const meetingVal = Number.parseInt(el.inputMeeting.value.trim(), 10);
        const statusVal = el.inputStatus.value === 'done' ? 'done' : 'pending';
        const titleVal = el.inputTitle.value.trim();
        const descVal = el.inputDesc.value.trim();
        const methodVal = getSelectedMethod();

        if (!Number.isInteger(meetingVal) || meetingVal < 1) {
            showAddError('Masukkan nomor pertemuan yang valid (minimal 1).');
            el.inputMeeting.focus();
            return;
        }
        if (!titleVal) {
            showAddError('Judul tugas wajib diisi.');
            el.inputTitle.focus();
            return;
        }
        if (!descVal) {
            showAddError('Deskripsi singkat wajib diisi.');
            el.inputDesc.focus();
            return;
        }

        let urlVal = '';
        let fileName = '';
        let fileData = '';

        if (methodVal === 'file') {
            const file = el.inputFile.files && el.inputFile.files[0];
            if (!file) {
                showAddError('Pilih file dokumen yang akan diunggah.');
                el.inputFile.focus();
                return;
            }
            if (file.size > MAX_FILE_BYTES) {
                showAddError('Ukuran file melebihi batas maksimal 2 MB.');
                return;
            }
            try {
                fileName = file.name;
                fileData = await readFileAsDataUrl(file);
            } catch {
                showAddError('File gagal diproses. Silakan pilih file lain.');
                return;
            }
        } else {
            urlVal = el.inputUrl.value.trim();
            if (!isSafeUrl(urlVal)) {
                showAddError('Masukkan URL yang valid (diawali https://, http://, atau ./).');
                el.inputUrl.focus();
                return;
            }
            if (methodVal === 'github' && !/github\.com/i.test(urlVal)) {
                showAddError('Masukkan tautan repositori GitHub yang valid.');
                el.inputUrl.focus();
                return;
            }
        }

        const newTask = {
            id: `task-${Date.now()}`,
            meeting: meetingVal,
            title: titleVal,
            description: descVal,
            status: statusVal,
            method: methodVal,
            url: urlVal,
            fileName,
            fileData
        };

        const nextTasks = [...state.tasks, newTask];
        if (!saveTasks(nextTasks)) {
            return;
        }

        state.tasks = nextTasks;
        closeModal(el.modalAddTask);
        renderTasks();
        showToast('Tugas baru berhasil disimpan.');
    }

    function bindEvents() {
        el.filterButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                state.filter = btn.dataset.filter || 'all';
                renderTasks();
            });
        });

        el.btnOpenLogin.addEventListener('click', openLoginModal);
        el.btnOpenAdd.addEventListener('click', openAddTaskModal);
        el.btnLogout.addEventListener('click', () => {
            state.isAdmin = false;
            saveAdminSession(false);
            renderAdminUI();
            renderTasks();
            showToast('Anda telah keluar dari mode admin.');
        });

        el.btnTogglePassword.addEventListener('click', () => {
            const isHidden = el.inputPassword.type === 'password';
            setPasswordVisibility(isHidden);
        });

        el.btnCancelLogin.addEventListener('click', () => closeModal(el.modalLogin));

        el.formLogin.addEventListener('submit', event => {
            event.preventDefault();
            if (el.inputPassword.value === ADMIN_PASSWORD) {
                state.isAdmin = true;
                saveAdminSession(true);
                closeModal(el.modalLogin);
                renderAdminUI();
                renderTasks();
                showToast('Login berhasil. Mode admin aktif.');
            } else {
                el.loginError.classList.remove('hidden');
                el.inputPassword.focus();
                el.inputPassword.select();
            }
        });

        el.methodRadios.forEach(radio => {
            radio.addEventListener('change', syncMethodFields);
        });

        el.inputFile.addEventListener('change', () => {
            const file = el.inputFile.files && el.inputFile.files[0];
            if (file) {
                const sizeKb = Math.max(1, Math.round(file.size / 1024));
                el.fileHelper.textContent = `File terpilih: ${file.name} (${sizeKb} KB)`;
            } else {
                el.fileHelper.textContent = 'Format PDF, DOCX, PPTX, TXT, ZIP, HTML, atau gambar (maks. 2 MB).';
            }
        });

        el.btnCancelAdd.addEventListener('click', () => closeModal(el.modalAddTask));
        el.formAddTask.addEventListener('submit', handleAddTaskSubmit);

        el.btnCancelDelete.addEventListener('click', () => {
            state.pendingDeleteId = null;
            closeModal(el.modalDelete);
        });

        el.btnConfirmDelete.addEventListener('click', () => {
            if (!state.pendingDeleteId) return;
            const nextTasks = state.tasks.filter(t => t.id !== state.pendingDeleteId);
            if (saveTasks(nextTasks)) {
                state.tasks = nextTasks;
                state.pendingDeleteId = null;
                closeModal(el.modalDelete);
                renderTasks();
                showToast('Tugas berhasil dihapus.');
            }
        });

        [el.modalLogin, el.modalAddTask, el.modalDelete].forEach(backdrop => {
            backdrop.addEventListener('click', event => {
                if (event.target === backdrop) {
                    closeModal(backdrop);
                }
            });
        });

        document.addEventListener('keydown', event => {
            if (event.key !== 'Escape') return;
            if (!el.modalLogin.classList.contains('hidden')) closeModal(el.modalLogin);
            if (!el.modalAddTask.classList.contains('hidden')) closeModal(el.modalAddTask);
            if (!el.modalDelete.classList.contains('hidden')) {
                state.pendingDeleteId = null;
                closeModal(el.modalDelete);
            }
        });
    }

    function init() {
        state.tasks = loadTasks();
        state.isAdmin = loadAdminSession();
        bindEvents();
        renderAdminUI();
        renderTasks();
    }

    init();
})();
