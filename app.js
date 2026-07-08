/**
 * Aplikasi Penilaian Kinerja Guru (PKG) SMP Tunas Hidup Harapan Kita
 * Main Application Logic
 */

// Supabase Client Initialization
const supabaseUrl = "https://gxjhlixjusaqcbyfjkvx.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd4amhsaXhqdXNhcWNieWZqa3Z4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM0ODEyOTYsImV4cCI6MjA5OTA1NzI5Nn0.tCjipTqGjnJoR55wsnsjvhNhrOAROIHg3AhmjsJ7n_Q";
const supabaseClient = (typeof supabase !== 'undefined') ? supabase.createClient(supabaseUrl, supabaseKey) : null;

// Global Chart Instances
let competencyBarChart = null;
let predicateDoughnutChart = null;
let reportRadarChart = null;

// Application State
const state = {
    teachers: [],
    evaluations: [],
    settings: {
        principalName: "Dr. H. Budi Santoso",
        principalNip: "197508122002121003"
    },
    activeTab: "dashboard",
    currentEditTeacherId: null,
    evaluationCurrentStep: 1
};

// Indicator Mapping
const INDICATORS = {
    pedagogik: [
        { code: "P1", text: "Mengenal karakteristik peserta didik secara mendalam." },
        { code: "P2", text: "Menguasai teori belajar dan prinsip-prinsip pembelajaran yang mendidik." },
        { code: "P3", text: "Pengembangan kurikulum dan rancangan pembelajaran (RPP/Modul Ajar)." },
        { code: "P4", text: "Menyelenggarakan pembelajaran yang mendidik dan interaktif." },
        { code: "P5", text: "Memfasilitasi pengembangan potensi peserta didik." }
    ],
    kepribadian: [
        { code: "K1", text: "Bertindak sesuai norma hukum, sosial, agama, dan kebudayaan nasional." },
        { code: "K2", text: "Menampilkan pribadi yang dewasa, arif, stabil, dan berwibawa." },
        { code: "K3", text: "Memiliki etos kerja tinggi, tanggung jawab, dan rasa bangga menjadi guru." }
    ],
    sosial: [
        { code: "S1", text: "Bersikap objektif, adil, serta tidak diskriminatif." },
        { code: "S2", text: "Berkomunikasi secara efektif dengan rekan sejawat, wali murid, dan masyarakat." },
        { code: "S3", text: "Beradaptasi di tempat bertugas untuk meningkatkan efektivitas kerja." }
    ],
    profesional: [
        { code: "PR1", text: "Menguasai materi, struktur, konsep, dan pola pikir keilmuan pendukung pelajaran." },
        { code: "PR2", text: "Melakukan tindakan reflektif demi peningkatan kualitas pembelajaran (PKB)." },
        { code: "PR3", text: "Memanfaatkan TIK untuk berkomunikasi dan mengembangkan diri." }
    ]
};

// Initialize Application
document.addEventListener("DOMContentLoaded", () => {
    app.init();
});

const app = {
    init() {
        // Check Authentication
        this.checkAuth();

        // Register Service Worker for PWA
        this.registerServiceWorker();

        // Initialize Theme preference from LocalStorage
        this.initTheme();

        // Load data from LocalStorage
        this.loadDatabase();
        
        // Initialize DOM Elements & Event Listeners
        this.initEvents();
        
        // Render Initial Tab & Load Setup
        this.switchTab(state.activeTab);
        this.updateHeaderDate();
        this.loadSettingsForm();
        this.updateEvaluatedTeacherDropdown();
        
        // Render Dashboard & Lists
        this.renderDashboard();
        this.renderTeachersTable();
        this.renderHistoryTable();
    },

    checkAuth() {
        const loggedIn = sessionStorage.getItem("pkg_logged_in") === "true";
        const overlay = document.getElementById("login-overlay");
        if (overlay) {
            if (loggedIn) {
                overlay.classList.add("hidden");
            } else {
                overlay.classList.remove("hidden");
            }
        }
    },

    handleLogin(e) {
        e.preventDefault();
        const usernameField = document.getElementById("login-username");
        const passwordField = document.getElementById("login-password");
        
        const username = usernameField.value.trim();
        const password = passwordField.value;
        
        if (username === "admin" && password === "admin123") {
            sessionStorage.setItem("pkg_logged_in", "true");
            this.checkAuth();
            this.showToast("Selamat datang! Anda berhasil masuk.", "success");
            
            // Clear inputs
            usernameField.value = "";
            passwordField.value = "";
        } else {
            this.showToast("Username atau Password salah!", "error");
        }
    },

    toggleLoginPassword() {
        const passwordField = document.getElementById("login-password");
        const toggleBtn = document.getElementById("toggle-login-password");
        if (passwordField && toggleBtn) {
            if (passwordField.type === "password") {
                passwordField.type = "text";
                toggleBtn.innerHTML = '<i class="ph-bold ph-eye-slash"></i>';
            } else {
                passwordField.type = "password";
                toggleBtn.innerHTML = '<i class="ph-bold ph-eye"></i>';
            }
        }
    },

    async handleLogout(e) {
        if (e) e.preventDefault();
        if (await this.showConfirm("Keluar Aplikasi", "Apakah Anda yakin ingin keluar dari sistem PKG ini?", false)) {
            sessionStorage.removeItem("pkg_logged_in");
            this.checkAuth();
            this.showToast("Anda berhasil keluar.", "info");
        }
    },

    registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', () => {
                navigator.serviceWorker.register('./sw.js')
                    .then((reg) => console.log('Service Worker registered successfully!', reg.scope))
                    .catch((err) => console.log('Service Worker registration failed:', err));
            });
        }
    },

    initTheme() {
        const savedTheme = localStorage.getItem("pkg_theme") || "light";
        const body = document.body;
        const themeBtn = document.getElementById("theme-toggle");
        const loginThemeBtn = document.getElementById("login-theme-toggle");
        
        body.className = `theme-${savedTheme}`;
        
        const iconHtml = savedTheme === "dark" 
            ? '<i class="ph-bold ph-sun"></i>' 
            : '<i class="ph-bold ph-moon"></i>';
            
        if (themeBtn) themeBtn.innerHTML = iconHtml;
        if (loginThemeBtn) loginThemeBtn.innerHTML = iconHtml;
    },

    // ==========================================================================
    // DATABASE MANAGEMENT
    // ==========================================================================
    // ==========================================================================
    // CUSTOM NOTIFICATIONS & DIALOG SYSTEM
    // ==========================================================================
    showToast(message, type = "success") {
        const container = document.getElementById("toast-container");
        if (!container) return;

        const toast = document.createElement("div");
        toast.className = `toast toast-${type}`;
        
        let iconClass = "ph-fill ph-check-circle";
        if (type === "error") iconClass = "ph-fill ph-x-circle";
        if (type === "warning") iconClass = "ph-fill ph-warning-octagon";
        if (type === "info") iconClass = "ph-fill ph-info";

        toast.innerHTML = `
            <div class="toast-icon"><i class="${iconClass}"></i></div>
            <div class="toast-message">${message}</div>
            <button class="toast-close"><i class="ph-bold ph-x"></i></button>
            <div class="toast-progress"></div>
        `;

        container.appendChild(toast);

        // Slide-in animation trigger
        setTimeout(() => toast.classList.add("show"), 10);

        // Close button action
        const closeBtn = toast.querySelector(".toast-close");
        closeBtn.addEventListener("click", () => {
            toast.classList.remove("show");
            setTimeout(() => toast.remove(), 400);
        });

        // Progress bar animation keyframes fallback
        const progress = toast.querySelector(".toast-progress");
        progress.style.transition = "transform 3s linear";
        progress.style.transform = "scaleX(1)";
        setTimeout(() => {
            progress.style.transform = "scaleX(0)";
        }, 50);

        // Auto dismiss after 3 seconds
        setTimeout(() => {
            if (toast.parentNode) {
                toast.classList.remove("show");
                setTimeout(() => toast.remove(), 400);
            }
        }, 3000);
    },

    showConfirm(title, message, isDanger = false) {
        return new Promise((resolve) => {
            const modal = document.getElementById("confirm-modal");
            const titleEl = document.getElementById("confirm-modal-title");
            const msgEl = document.getElementById("confirm-modal-message");
            const okBtn = document.getElementById("btn-confirm-ok");
            const cancelBtn = document.getElementById("btn-confirm-cancel");
            const iconWrapper = document.getElementById("confirm-icon-wrapper");
            const iconEl = document.getElementById("confirm-icon");

            titleEl.textContent = title;
            msgEl.textContent = message;

            if (isDanger) {
                iconWrapper.className = "confirm-icon-wrapper confirm-icon-danger";
                iconEl.className = "ph-bold ph-trash";
                okBtn.className = "btn btn-danger";
            } else {
                iconWrapper.className = "confirm-icon-wrapper";
                iconEl.className = "ph-bold ph-warning";
                okBtn.className = "btn btn-primary";
            }

            modal.classList.add("active");

            // Clean up previous event listeners by cloning
            const newOkBtn = okBtn.cloneNode(true);
            const newCancelBtn = cancelBtn.cloneNode(true);
            okBtn.parentNode.replaceChild(newOkBtn, okBtn);
            cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);

            newOkBtn.addEventListener("click", () => {
                modal.classList.remove("active");
                resolve(true);
            });

            newCancelBtn.addEventListener("click", () => {
                modal.classList.remove("active");
                resolve(false);
            });
        });
    },

    // ==========================================================================
    // DATABASE MANAGEMENT
    // ==========================================================================
    loadDatabase() {
        this.loadDatabaseLocal();
        this.loadDatabaseSupabase();
    },

    loadDatabaseLocal() {
        try {
            const teachersData = localStorage.getItem("pkg_teachers");
            const evalsData = localStorage.getItem("pkg_evaluations");
            const settingsData = localStorage.getItem("pkg_settings");

            if (teachersData) {
                state.teachers = JSON.parse(teachersData);
            } else {
                // Auto-seed real teachers database on empty initialization
                state.teachers = this.getDefaultTeachersList();
                this.saveDatabaseLocalOnly();
            }
            if (evalsData) state.evaluations = JSON.parse(evalsData);
            if (settingsData) state.settings = JSON.parse(settingsData);
        } catch (e) {
            console.error("Gagal memuat database dari localStorage:", e);
            this.showToast("Terjadi kesalahan saat memuat data. Silakan reset database di Pengaturan jika error berlanjut.", "error");
        }
    },

    async loadDatabaseSupabase() {
        if (!supabaseClient) {
            console.warn("Supabase client is not initialized.");
            return;
        }

        try {
            console.log("Memulai sinkronisasi data dari Supabase...");
            
            // 1. Fetch Teachers
            const { data: teachers, error: teachersError } = await supabaseClient
                .from('teachers')
                .select('*');
            
            if (teachersError) throw teachersError;

            // 2. Fetch Evaluations
            const { data: evaluations, error: evalsError } = await supabaseClient
                .from('evaluations')
                .select('*');
                
            if (evalsError) throw evalsError;

            // 3. Fetch Settings
            const { data: settings, error: settingsError } = await supabaseClient
                .from('settings')
                .select('*')
                .eq('id', 'global')
                .single();
                
            if (settingsError && settingsError.code !== 'PGRST116') {
                throw settingsError;
            }

            let hasChanges = false;
            
            if (teachers && teachers.length > 0) {
                const parsedTeachers = teachers.map(t => ({
                    id: t.id,
                    name: t.name,
                    nip: t.nip,
                    subject: t.subject,
                    grade: t.grade,
                    status: t.status
                }));
                
                if (JSON.stringify(state.teachers) !== JSON.stringify(parsedTeachers)) {
                    state.teachers = parsedTeachers;
                    hasChanges = true;
                }
            } else if (state.teachers.length > 0) {
                console.log("Supabase kosong, mengunggah data lokal ke Supabase...");
                await this.syncAllLocalToSupabase();
                return;
            }

            if (evaluations) {
                const parsedEvaluations = evaluations.map(e => ({
                    id: e.id,
                    teacherId: e.teacher_id,
                    teacherName: e.teacher_name,
                    period: e.period,
                    semester: e.semester,
                    scores: e.scores,
                    rawScore: e.raw_score,
                    maxScore: e.max_score,
                    percentage: parseFloat(e.percentage),
                    predicate: e.predicate,
                    date: e.date
                }));

                // Sort by date descending to match local order expectations
                parsedEvaluations.sort((a,b) => b.date.localeCompare(a.date));

                if (JSON.stringify(state.evaluations) !== JSON.stringify(parsedEvaluations)) {
                    state.evaluations = parsedEvaluations;
                    hasChanges = true;
                }
            }

            if (settings) {
                const parsedSettings = {
                    principalName: settings.principal_name,
                    principalNip: settings.principal_nip
                };

                if (JSON.stringify(state.settings) !== JSON.stringify(parsedSettings)) {
                    state.settings = parsedSettings;
                    hasChanges = true;
                }
            } else {
                await supabaseClient.from('settings').upsert({
                    id: 'global',
                    principal_name: state.settings.principalName,
                    principal_nip: state.settings.principalNip
                });
            }

            if (hasChanges) {
                this.saveDatabaseLocalOnly();
                
                this.renderDashboard();
                this.renderTeachersTable();
                this.renderHistoryTable();
                this.updateEvaluatedTeacherDropdown();
                this.loadSettingsForm();
                
                this.showToast("Data disinkronkan dengan Supabase!", "success");
            } else {
                console.log("Data lokal sudah selaras dengan Supabase.");
            }

        } catch (error) {
            console.error("Gagal sinkronisasi data dari Supabase:", error);
            this.showToast("Gagal memuat data dari Supabase. Menggunakan data lokal (offline).", "warning");
        }
    },

    async syncAllLocalToSupabase() {
        if (!supabaseClient) return;
        try {
            console.log("Mengunggah seluruh database lokal ke Supabase...");
            
            // 1. Upload Teachers
            if (state.teachers.length > 0) {
                const teachersToUpload = state.teachers.map(t => ({
                    id: t.id,
                    name: t.name,
                    nip: t.nip,
                    subject: t.subject,
                    grade: t.grade,
                    status: t.status
                }));
                const { error: tErr } = await supabaseClient.from('teachers').upsert(teachersToUpload);
                if (tErr) throw tErr;
            }

            // 2. Upload Evaluations
            if (state.evaluations.length > 0) {
                const evalsToUpload = state.evaluations.map(e => ({
                    id: e.id,
                    teacher_id: e.teacherId,
                    teacher_name: e.teacherName,
                    period: e.period,
                    semester: e.semester,
                    scores: e.scores,
                    raw_score: e.rawScore,
                    max_score: e.maxScore,
                    percentage: e.percentage,
                    predicate: e.predicate,
                    date: e.date
                }));
                const { error: eErr } = await supabaseClient.from('evaluations').upsert(evalsToUpload);
                if (eErr) throw eErr;
            }

            // 3. Upload Settings
            const { error: sErr } = await supabaseClient.from('settings').upsert({
                id: 'global',
                principal_name: state.settings.principalName,
                principal_nip: state.settings.principalNip
            });
            if (sErr) throw sErr;

            this.showToast("Inisialisasi & sinkronisasi awal Supabase berhasil!", "success");
        } catch (error) {
            console.error("Gagal mengunggah data lokal ke Supabase:", error);
            this.showToast("Gagal mengunggah data ke Supabase.", "error");
        }
    },

    saveDatabase() {
        this.saveDatabaseLocalOnly();
        // updates are pushed on a per-action basis, but we can do a settings sync here as a fallback
        if (supabaseClient) {
            supabaseClient.from('settings').upsert({
                id: 'global',
                principal_name: state.settings.principalName,
                principal_nip: state.settings.principalNip
            }).catch(err => console.error("Gagal sync settings ke Supabase:", err));
        }
    },

    saveDatabaseLocalOnly() {
        try {
            localStorage.setItem("pkg_teachers", JSON.stringify(state.teachers));
            localStorage.setItem("pkg_evaluations", JSON.stringify(state.evaluations));
            localStorage.setItem("pkg_settings", JSON.stringify(state.settings));
        } catch (e) {
            console.error("Gagal menyimpan database ke localStorage:", e);
            this.showToast("Penyimpanan lokal penuh atau tidak diizinkan oleh browser.", "error");
        }
    },

    getDefaultTeachersList() {
        return [
            { id: "t_1", name: "Brigita Ajeng Dwiandari, S.Pd", nip: "9043764665230001", subject: "Agama Katolik", grade: "Kelas VII, VIII, IX", status: "GTY" },
            { id: "t_2", name: "Fransiska Virgiana M, S.Pd", nip: "9043764665230002", subject: "Agama Kristen", grade: "Kelas VII, VIII, IX", status: "GTY" },
            { id: "t_3", name: "Adin Refqi L., S.Pd.I., M.Pd.", nip: "198506122010121002", subject: "Agama Islam", grade: "Kelas VII, VIII, IX", status: "PNS" },
            { id: "t_4", name: "Ismadi, S.Pd", nip: "9043764665230003", subject: "Agama Buddha", grade: "Kelas VII, VIII, IX", status: "GTY" },
            { id: "t_5", name: "WS. Inggried Budiarti, S.Pd", nip: "9043764665230004", subject: "Agama Konghucu", grade: "Kelas VII, VIII, IX", status: "GTT" },
            { id: "t_6", name: "Sunedi Trihatmojo, S.Pd., M.Pd.", nip: "197904082005011003", subject: "Pendidikan Pancasila & Coding", grade: "Kelas VII, VIII, IX", status: "PNS" },
            { id: "t_7", name: "Muchamad Faizal Umar, S.Pd.", nip: "198212052009031005", subject: "Bahasa Indonesia", grade: "Kelas VII, VIII, IX", status: "PNS" },
            { id: "t_8", name: "Yanuar Evanto, S.Pd", nip: "198007142006041002", subject: "IPA & TIK", grade: "Kelas VIII & IX", status: "PNS" },
            { id: "t_9", name: "Atmo Kusumo, S.Pd", nip: "9043764665230005", subject: "Bahasa Inggris & TIK", grade: "Kelas VII, VIII, IX", status: "GTY" },
            { id: "t_10", name: "Thevea Yurike R., S.Pd.", nip: "9043764665230006", subject: "Matematika", grade: "Kelas VII, VIII, IX", status: "GTY" },
            { id: "t_11", name: "Widaningsih, S.Pd.", nip: "197608242002122003", subject: "IPS", grade: "Kelas VII & VIII", status: "PNS" },
            { id: "t_12", name: "Yunita Mentari Putri, S. Sn", nip: "9043764665230007", subject: "Seni Budaya", grade: "Kelas VII, VIII, IX", status: "GTT" },
            { id: "t_13", name: "Anom Kudho Winanto, S.Sn.", nip: "9043764665230008", subject: "Bahasa Jawa", grade: "Kelas VII & VIII", status: "GTY" },
            { id: "t_14", name: "Dyfa Erwinsyah Putra, S.Pd.", nip: "9043764665230009", subject: "PJOK", grade: "Kelas VII, VIII, IX", status: "GTT" },
            { id: "t_15", name: "Elsa Anggraeni, S.T.", nip: "9043764665230010", subject: "Bahasa Mandarin", grade: "Kelas VII, VIII, IX", status: "GTY" },
            { id: "t_16", name: "Morys Murti Kenti, S.Pd.", nip: "9043764665230011", subject: "BK", grade: "Kelas VII, VIII, IX", status: "GTY" }
        ];
    },

    seedMockData() {
        state.teachers = this.getDefaultTeachersList();

        const mockEvaluations = [
            {
                id: "ev_1",
                teacherId: "t_3",
                teacherName: "Adin Refqi L., S.Pd.I., M.Pd.",
                period: "2025/2026",
                semester: "Ganjil",
                scores: {
                    q_pedagogik_1: 4, q_pedagogik_2: 3, q_pedagogik_3: 3, q_pedagogik_4: 4, q_pedagogik_5: 3,
                    q_kepribadian_1: 4, q_kepribadian_2: 4, q_kepribadian_3: 3,
                    q_sosial_1: 4, q_sosial_2: 3, q_sosial_3: 3,
                    q_profesional_1: 4, q_profesional_2: 3, q_profesional_3: 4
                },
                rawScore: 49,
                maxScore: 56,
                percentage: 87.5,
                predicate: "Baik",
                date: "2025-11-20"
            },
            {
                id: "ev_2",
                teacherId: "t_6",
                teacherName: "Sunedi Trihatmojo, S.Pd., M.Pd.",
                period: "2025/2026",
                semester: "Ganjil",
                scores: {
                    q_pedagogik_1: 4, q_pedagogik_2: 4, q_pedagogik_3: 4, q_pedagogik_4: 4, q_pedagogik_5: 3,
                    q_kepribadian_1: 4, q_kepribadian_2: 4, q_kepribadian_3: 4,
                    q_sosial_1: 4, q_sosial_2: 4, q_sosial_3: 4,
                    q_profesional_1: 4, q_profesional_2: 3, q_profesional_3: 4
                },
                rawScore: 53,
                maxScore: 56,
                percentage: 94.6,
                predicate: "Sangat Baik",
                date: "2025-11-21"
            },
            {
                id: "ev_3",
                teacherId: "t_14",
                teacherName: "Dyfa Erwinsyah Putra, S.Pd.",
                period: "2025/2026",
                semester: "Ganjil",
                scores: {
                    q_pedagogik_1: 3, q_pedagogik_2: 2, q_pedagogik_3: 3, q_pedagogik_4: 3, q_pedagogik_5: 2,
                    q_kepribadian_1: 3, q_kepribadian_2: 3, q_kepribadian_3: 3,
                    q_sosial_1: 3, q_sosial_2: 3, q_sosial_3: 3,
                    q_profesional_1: 3, q_profesional_2: 2, q_profesional_3: 3
                },
                rawScore: 40,
                maxScore: 56,
                percentage: 71.4,
                predicate: "Cukup",
                date: "2025-11-22"
            }
        ];

        state.evaluations = mockEvaluations;
        this.saveDatabaseLocalOnly();
        
        // Overwrite Supabase with seeded data
        this.syncAllLocalToSupabase();
        
        this.renderDashboard();
        this.renderTeachersTable();
        this.renderHistoryTable();
        this.updateEvaluatedTeacherDropdown();
        this.showToast("Database guru asli dan riwayat simulasi berhasil dimuat!", "success");
    },

    async clearDatabase() {
        if (await this.showConfirm("Kosongkan Database", "Apakah Anda yakin ingin menghapus seluruh data guru, riwayat penilaian, dan pengaturan di aplikasi ini? Tindakan ini tidak dapat dibatalkan!", true)) {
            localStorage.clear();
            state.teachers = [];
            state.evaluations = [];
            state.settings = {
                principalName: "Dr. H. Budi Santoso",
                principalNip: "197508122002121003"
            };
            this.saveDatabaseLocalOnly();
            
            // Delete all records in Supabase
            if (supabaseClient) {
                try {
                    await supabaseClient.from('teachers').delete().neq('id', 'null');
                    await supabaseClient.from('evaluations').delete().neq('id', 'null');
                    await supabaseClient.from('settings').delete().eq('id', 'global');
                    console.log("Supabase database cleared.");
                } catch (err) {
                    console.error("Gagal membersihkan data di Supabase:", err);
                }
            }
            
            this.renderDashboard();
            this.renderTeachersTable();
            this.renderHistoryTable();
            this.updateEvaluatedTeacherDropdown();
            this.loadSettingsForm();
            this.showToast("Database berhasil dikosongkan.", "success");
        }
    },

    exportDatabase() {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `pkg_thhk_backup_${new Date().toISOString().slice(0,10)}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    },

    importDatabase(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const importedData = JSON.parse(evt.target.result);
                if (importedData.teachers && importedData.evaluations && importedData.settings) {
                    state.teachers = importedData.teachers;
                    state.evaluations = importedData.evaluations;
                    state.settings = importedData.settings;
                    
                    app.saveDatabaseLocalOnly();
                    
                    // Sync the imported database to Supabase
                    app.syncAllLocalToSupabase();
                    
                    app.renderDashboard();
                    app.renderTeachersTable();
                    app.renderHistoryTable();
                    app.updateEvaluatedTeacherDropdown();
                    app.loadSettingsForm();
                    app.showToast("Database berhasil dipulihkan dari file cadangan!", "success");
                } else {
                    app.showToast("Format file cadangan tidak valid.", "error");
                }
            } catch (err) {
                app.showToast("Gagal membaca file cadangan. Pastikan file berupa JSON yang benar.", "error");
            }
        };
        reader.readAsText(file);
    },

    // ==========================================================================
    // SPA ROUTING / TAB SYSTEM
    // ==========================================================================
    switchTab(tabId) {
        state.activeTab = tabId;
        
        // Update Sidebar menu classes
        document.querySelectorAll(".nav-item").forEach(item => {
            if (item.getAttribute("data-tab") === tabId) {
                item.classList.add("active");
            } else {
                item.classList.remove("active");
            }
        });
        
        // Switch content panels visibility
        document.querySelectorAll(".content-panel").forEach(panel => {
            if (panel.getAttribute("id") === `panel-${tabId}`) {
                panel.classList.add("active");
            } else {
                panel.classList.remove("active");
            }
        });
        
        // Update Topbar Title
        const titleMap = {
            dashboard: "Dashboard Ringkasan",
            teachers: "Manajemen Data Guru",
            evaluation: "Penilaian Baru Guru",
            history: "Riwayat & Laporan Kinerja",
            settings: "Pengaturan Sistem"
        };
        document.getElementById("page-current-title").textContent = titleMap[tabId] || "Sistem PKG";
        
        // Show/Hide Evaluation Sticky Progress Bar
        const stickyBar = document.getElementById("eval-status-bar");
        if (tabId === "evaluation") {
            stickyBar.style.display = "block";
            this.resetEvaluationForm();
        } else {
            stickyBar.style.display = "none";
        }

        // Trigger chart redraw on tab navigation if needed
        if (tabId === "dashboard") {
            this.renderDashboardCharts();
        }
        
        // Close Mobile Sidebar
        document.querySelector(".app-sidebar").classList.remove("mobile-open");
    },

    // ==========================================================================
    // UTILITIES & EVENT HANDLERS SETUP
    // ==========================================================================
    initEvents() {
        // Tab switching clicks
        document.querySelectorAll(".nav-item").forEach(item => {
            item.addEventListener("click", (e) => {
                e.preventDefault();
                const tab = item.getAttribute("data-tab");
                this.switchTab(tab);
            });
        });

        // Mobile sidebar toggle
        document.getElementById("mobile-sidebar-toggle").addEventListener("click", () => {
            document.querySelector(".app-sidebar").classList.add("mobile-open");
        });

        // Click outside mobile sidebar to close
        document.addEventListener("click", (e) => {
            const sidebar = document.querySelector(".app-sidebar");
            const toggleBtn = document.getElementById("mobile-sidebar-toggle");
            if (sidebar.classList.contains("mobile-open") && 
                !sidebar.contains(e.target) && 
                !toggleBtn.contains(e.target)) {
                sidebar.classList.remove("mobile-open");
            }
        });

        // Theme Toggle (Light/Dark)
        const toggleThemeFn = () => {
            const body = document.body;
            let newTheme = "light";
            
            if (body.classList.contains("theme-light")) {
                body.classList.remove("theme-light");
                body.classList.add("theme-dark");
                newTheme = "dark";
            } else {
                body.classList.remove("theme-dark");
                body.classList.add("theme-light");
                newTheme = "light";
            }
            
            localStorage.setItem("pkg_theme", newTheme);
            
            // Update icons on both buttons
            const iconHtml = newTheme === "dark" 
                ? '<i class="ph-bold ph-sun"></i>' 
                : '<i class="ph-bold ph-moon"></i>';
            
            const themeBtn = document.getElementById("theme-toggle");
            const loginThemeBtn = document.getElementById("login-theme-toggle");
            
            if (themeBtn) themeBtn.innerHTML = iconHtml;
            if (loginThemeBtn) loginThemeBtn.innerHTML = iconHtml;
            
            // Re-render charts to adapt to color theme variables
            if (state.activeTab === "dashboard") {
                this.renderDashboardCharts();
            }
        };

        const themeBtn = document.getElementById("theme-toggle");
        const loginThemeBtn = document.getElementById("login-theme-toggle");
        
        if (themeBtn) themeBtn.addEventListener("click", toggleThemeFn);
        if (loginThemeBtn) loginThemeBtn.addEventListener("click", toggleThemeFn);

        // Teacher Search & Filters
        document.getElementById("teacher-search").addEventListener("input", () => this.renderTeachersTable());
        document.getElementById("teacher-filter-status").addEventListener("change", () => this.renderTeachersTable());
        
        // History Search & Filters
        document.getElementById("history-search").addEventListener("input", () => this.renderHistoryTable());
        document.getElementById("history-filter-period").addEventListener("change", () => this.renderHistoryTable());
        document.getElementById("history-filter-predicate").addEventListener("change", () => this.renderHistoryTable());

        // Teacher Modal Triggers
        document.getElementById("btn-add-teacher").addEventListener("click", () => this.openTeacherModal());
        document.getElementById("teacher-modal-close").addEventListener("click", () => this.closeTeacherModal());
        document.getElementById("btn-teacher-cancel").addEventListener("click", () => this.closeTeacherModal());
        document.getElementById("teacher-form").addEventListener("submit", (e) => this.saveTeacher(e));

        // Settings Forms
        document.getElementById("settings-profile-form").addEventListener("submit", (e) => this.saveSettingsProfile(e));
        document.getElementById("btn-seed-data").addEventListener("click", () => this.seedMockData());
        document.getElementById("btn-clear-db").addEventListener("click", () => this.clearDatabase());
        document.getElementById("btn-export-db").addEventListener("click", () => this.exportDatabase());
        document.getElementById("import-file-input").addEventListener("change", (e) => this.importDatabase(e));

        // Evaluation Form Setup & Steps
        document.getElementById("btn-eval-prev").addEventListener("click", () => this.goToPrevStep());
        document.getElementById("btn-eval-next").addEventListener("click", () => this.goToNextStep());
        document.getElementById("evaluation-form").addEventListener("submit", (e) => this.submitEvaluation(e));
        document.getElementById("evaluation-form").addEventListener("change", () => this.calculateEvaluationProgress());
        
        // Close Report Modal
        document.getElementById("btn-close-report").addEventListener("click", () => {
            document.getElementById("report-modal").classList.remove("active");
        });

        // Login & Logout Listeners
        document.getElementById("login-form").addEventListener("submit", (e) => this.handleLogin(e));
        document.getElementById("toggle-login-password").addEventListener("click", () => this.toggleLoginPassword());
        document.getElementById("btn-logout-sidebar").addEventListener("click", (e) => this.handleLogout(e));
    },

    updateHeaderDate() {
        const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
        const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
        
        const now = new Date();
        const dayName = days[now.getDay()];
        const date = now.getDate();
        const monthName = months[now.getMonth()];
        const year = now.getFullYear();
        
        document.getElementById("header-date").textContent = `${dayName}, ${date} ${monthName} ${year}`;
    },

    // ==========================================================================
    // TEACHERS CRUD
    // ==========================================================================
    renderTeachersTable() {
        const searchVal = document.getElementById("teacher-search").value.toLowerCase();
        const filterStatus = document.getElementById("teacher-filter-status").value;
        const tableBody = document.getElementById("teachers-table-body");
        
        tableBody.innerHTML = "";
        
        const filteredTeachers = state.teachers.filter(teacher => {
            const matchesSearch = teacher.name.toLowerCase().includes(searchVal) || teacher.nip.includes(searchVal);
            const matchesStatus = filterStatus === "all" || teacher.status === filterStatus;
            return matchesSearch && matchesStatus;
        });

        if (filteredTeachers.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center text-muted">Tidak ada data guru ditemukan.</td>
                </tr>
            `;
            return;
        }

        filteredTeachers.forEach(teacher => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>
                    <div class="fw-medium">${teacher.name}</div>
                </td>
                <td><code>${teacher.nip}</code></td>
                <td>${teacher.subject}</td>
                <td>${teacher.grade}</td>
                <td><span class="badge ${this.getKepegawaianBadgeClass(teacher.status)}">${teacher.status}</span></td>
                <td>
                    <div class="flex-buttons-row" style="gap: 8px;">
                        <button class="btn btn-secondary" style="padding: 6px 12px; font-size:12px;" onclick="app.editTeacher('${teacher.id}')">
                            <i class="ph-bold ph-pencil-simple"></i> Edit
                        </button>
                        <button class="btn btn-danger" style="padding: 6px 12px; font-size:12px;" onclick="app.deleteTeacher('${teacher.id}')">
                            <i class="ph-bold ph-trash"></i> Hapus
                        </button>
                    </div>
                </td>
            `;
            tableBody.appendChild(tr);
        });
    },

    getKepegawaianBadgeClass(status) {
        if (status === "PNS") return "badge-success";
        if (status === "GTY") return "badge-info";
        return "badge-warning";
    },

    openTeacherModal(teacherId = null) {
        const form = document.getElementById("teacher-form");
        form.reset();
        
        if (teacherId) {
            const teacher = state.teachers.find(t => t.id === teacherId);
            if (teacher) {
                state.currentEditTeacherId = teacherId;
                document.getElementById("teacher-modal-title").textContent = "Edit Data Guru";
                document.getElementById("teacher-id-field").value = teacher.id;
                document.getElementById("teacher-name-field").value = teacher.name;
                document.getElementById("teacher-nip-field").value = teacher.nip;
                document.getElementById("teacher-subject-field").value = teacher.subject;
                document.getElementById("teacher-grade-field").value = teacher.grade;
                document.getElementById("teacher-status-field").value = teacher.status;
            }
        } else {
            state.currentEditTeacherId = null;
            document.getElementById("teacher-modal-title").textContent = "Tambah Guru Baru";
            document.getElementById("teacher-id-field").value = "";
        }
        
        document.getElementById("teacher-modal").classList.add("active");
    },

    closeTeacherModal() {
        document.getElementById("teacher-modal").classList.remove("active");
    },

    saveTeacher(e) {
        e.preventDefault();
        
        const id = document.getElementById("teacher-id-field").value;
        const name = document.getElementById("teacher-name-field").value.trim();
        const nip = document.getElementById("teacher-nip-field").value.trim();
        const subject = document.getElementById("teacher-subject-field").value.trim();
        const grade = document.getElementById("teacher-grade-field").value.trim();
        const status = document.getElementById("teacher-status-field").value;
        
        if (!name || !nip || !subject || !grade || !status) {
            this.showToast("Harap lengkapi semua field wajib!", "warning");
            return;
        }

        const targetId = id || "t_" + Date.now();
        const teacherData = { id: targetId, name, nip, subject, grade, status };

        if (id) {
            // Edit existing teacher
            const index = state.teachers.findIndex(t => t.id === id);
            if (index !== -1) {
                state.teachers[index] = teacherData;
                
                // Update historical evaluations teacher names too
                state.evaluations.forEach(ev => {
                    if (ev.teacherId === id) {
                        ev.teacherName = name;
                        
                        // Push updated evaluation name to Supabase
                        if (supabaseClient) {
                            supabaseClient.from('evaluations')
                                .update({ teacher_name: name })
                                .eq('id', ev.id)
                                .catch(err => console.error("Gagal sync nama guru di evaluasi ke Supabase:", err));
                        }
                    }
                });
            }
        } else {
            // Add new teacher
            state.teachers.push(teacherData);
        }
        
        // Push teacher data to Supabase
        if (supabaseClient) {
            supabaseClient.from('teachers')
                .upsert(teacherData)
                .then(({ error }) => {
                    if (error) {
                        console.error("Gagal menyimpan data guru ke Supabase:", error);
                        this.showToast("Gagal menyimpan data guru ke cloud (Supabase), tersimpan secara lokal.", "warning");
                    } else {
                        console.log("Data guru berhasil disinkronkan ke Supabase.");
                    }
                });
        }

        this.saveDatabaseLocalOnly();
        this.closeTeacherModal();
        this.renderTeachersTable();
        this.renderDashboard();
        this.updateEvaluatedTeacherDropdown();
        this.showToast("Data guru berhasil disimpan.", "success");
    },

    editTeacher(id) {
        this.openTeacherModal(id);
    },

    async deleteTeacher(id) {
        const teacher = state.teachers.find(t => t.id === id);
        if (!teacher) return;
        
        if (await this.showConfirm("Hapus Data Guru", `Apakah Anda yakin ingin menghapus data guru "${teacher.name}"? Semua riwayat penilaian terkait guru ini juga akan ikut dihapus secara permanen.`, true)) {
            state.teachers = state.teachers.filter(t => t.id !== id);
            state.evaluations = state.evaluations.filter(ev => ev.teacherId !== id);
            
            // Delete from Supabase
            if (supabaseClient) {
                supabaseClient.from('teachers')
                    .delete()
                    .eq('id', id)
                    .then(({ error }) => {
                        if (error) console.error("Gagal menghapus guru di Supabase:", error);
                    });
                
                supabaseClient.from('evaluations')
                    .delete()
                    .eq('teacher_id', id)
                    .then(({ error }) => {
                        if (error) console.error("Gagal menghapus riwayat evaluasi guru di Supabase:", error);
                    });
            }

            this.saveDatabaseLocalOnly();
            this.renderTeachersTable();
            this.renderHistoryTable();
            this.renderDashboard();
            this.updateEvaluatedTeacherDropdown();
            this.showToast(`Data guru "${teacher.name}" berhasil dihapus.`, "info");
        }
    },

    updateEvaluatedTeacherDropdown() {
        const select = document.getElementById("eval-teacher-id");
        select.innerHTML = '<option value="">-- Pilih Guru --</option>';
        
        // Sort teachers alphabetically by name
        const sortedTeachers = [...state.teachers].sort((a,b) => a.name.localeCompare(b.name));
        
        sortedTeachers.forEach(teacher => {
            const opt = document.createElement("option");
            opt.value = teacher.id;
            opt.textContent = `${teacher.name} (${teacher.subject})`;
            select.appendChild(opt);
        });
    },

    // ==========================================================================
    // SETTINGS PROFILE MANAGEMENT
    // ==========================================================================
    loadSettingsForm() {
        document.getElementById("settings-principal-name").value = state.settings.principalName || "";
        document.getElementById("settings-principal-nip").value = state.settings.principalNip || "";
        
        // Update values in sidebar footer
        document.getElementById("sidebar-principal-name").textContent = state.settings.principalName || "Dr. H. Budi Santoso";
        document.getElementById("sidebar-principal-nip").textContent = `NIP. ${state.settings.principalNip || "197508122002121003"}`;
    },

    saveSettingsProfile(e) {
        e.preventDefault();
        
        const name = document.getElementById("settings-principal-name").value.trim();
        const nip = document.getElementById("settings-principal-nip").value.trim();
        
        if (!name || !nip) {
            this.showToast("Harap isi nama dan NIP Kepala Sekolah!", "warning");
            return;
        }

        state.settings.principalName = name;
        state.settings.principalNip = nip;
        
        // Push settings to Supabase
        if (supabaseClient) {
            supabaseClient.from('settings')
                .upsert({
                    id: 'global',
                    principal_name: name,
                    principal_nip: nip
                })
                .then(({ error }) => {
                    if (error) {
                        console.error("Gagal menyimpan settings ke Supabase:", error);
                        this.showToast("Gagal menyimpan pengaturan ke cloud (Supabase), tersimpan secara lokal.", "warning");
                    } else {
                        console.log("Pengaturan berhasil disinkronkan ke Supabase.");
                    }
                });
        }

        this.saveDatabaseLocalOnly();
        this.loadSettingsForm();
        this.showToast("Profil Kepala Sekolah berhasil disimpan.", "success");
    },

    // ==========================================================================
    // EVALUATION FORM WIZARD LOGIC
    // ==========================================================================
    resetEvaluationForm() {
        state.evaluationCurrentStep = 1;
        document.getElementById("evaluation-form").reset();
        document.getElementById("eval-teacher-id").value = "";
        
        this.goToStep(1);
        this.calculateEvaluationProgress();
    },

    goToStep(stepNum) {
        state.evaluationCurrentStep = stepNum;
        
        // Update Step headers visual indicator
        document.querySelectorAll(".wizard-step").forEach(step => {
            const stepId = parseInt(step.getAttribute("data-step"));
            step.className = "wizard-step"; // clear
            
            if (stepId === stepNum) {
                step.classList.add("active");
            } else if (stepId < stepNum) {
                step.classList.add("completed");
            }
        });
        
        // Hide all steps, show active
        document.querySelectorAll(".step-content").forEach(content => {
            content.classList.remove("active");
        });
        document.getElementById(`step-${stepNum}-content`).classList.add("active");
        
        // Update navigation buttons
        const prevBtn = document.getElementById("btn-eval-prev");
        const nextBtn = document.getElementById("btn-eval-next");
        const submitBtn = document.getElementById("btn-eval-submit");
        
        if (stepNum === 1) {
            prevBtn.disabled = true;
        } else {
            prevBtn.disabled = false;
        }
        
        if (stepNum === 4) {
            nextBtn.classList.add("d-none");
            submitBtn.classList.remove("d-none");
        } else {
            nextBtn.classList.remove("d-none");
            submitBtn.classList.add("d-none");
        }

        // Scroll to top of evaluation card container smoothly
        document.getElementById("panel-evaluation").scrollIntoView({ behavior: "smooth", block: "start" });
    },

    goToNextStep() {
        if (state.evaluationCurrentStep < 4) {
            this.goToStep(state.evaluationCurrentStep + 1);
        }
    },

    goToPrevStep() {
        if (state.evaluationCurrentStep > 1) {
            this.goToStep(state.evaluationCurrentStep - 1);
        }
    },

    calculateEvaluationProgress() {
        const form = document.getElementById("evaluation-form");
        const formData = new FormData(form);
        
        // Count how many questions are answered (we have 14 questions total)
        let answeredQuestions = 0;
        let sumScore = 0;
        
        // Questions codes
        const questionsKeys = [
            "q_pedagogik_1", "q_pedagogik_2", "q_pedagogik_3", "q_pedagogik_4", "q_pedagogik_5",
            "q_kepribadian_1", "q_kepribadian_2", "q_kepribadian_3",
            "q_sosial_1", "q_sosial_2", "q_sosial_3",
            "q_profesional_1", "q_profesional_2", "q_profesional_3"
        ];
        
        questionsKeys.forEach(key => {
            const val = formData.get(key);
            if (val !== null) {
                answeredQuestions++;
                sumScore += parseInt(val);
            }
        });
        
        // Update progress indicators
        document.getElementById("sticky-progress-text").textContent = `${answeredQuestions} / 14 Indikator Terisi`;
        
        const progressPercentage = (answeredQuestions / 14) * 100;
        document.getElementById("sticky-progress-fill").style.width = `${progressPercentage}%`;
        
        // Projected Result calculation
        // Total score standard max is 14 indicators * 4 = 56
        const maxScore = 56;
        
        // If no questions are answered, just show 0
        const percentageResult = answeredQuestions > 0 ? ((sumScore / (answeredQuestions * 4)) * 100) : 0;
        const percentageRounded = percentageResult.toFixed(1);
        
        document.getElementById("sticky-score-value").textContent = `${percentageRounded}%`;
        
        // Calculate dynamic predicate
        let predicateText = "-";
        let badgeClass = "";
        
        if (answeredQuestions > 0) {
            if (percentageResult >= 91) {
                predicateText = "Sangat Baik (A)";
                badgeClass = "badge-success";
            } else if (percentageResult >= 76) {
                predicateText = "Baik (B)";
                badgeClass = "badge-success";
            } else if (percentageResult >= 61) {
                predicateText = "Cukup (C)";
                badgeClass = "badge-warning";
            } else if (percentageResult >= 51) {
                predicateText = "Sedang (D)";
                badgeClass = "badge-warning";
            } else {
                predicateText = "Kurang (E)";
                badgeClass = "badge-danger";
            }
        }
        
        const badge = document.getElementById("sticky-predikat-badge");
        badge.textContent = predicateText;
        badge.className = `badge ${badgeClass || 'd-none'}`;
        
        return {
            answered: answeredQuestions,
            rawScore: sumScore,
            maxScore: maxScore,
            percentage: parseFloat(percentageRounded),
            predicate: predicateText.split(" (")[0] // Extract clean word, e.g. "Baik"
        };
    },

    async submitEvaluation(e) {
        e.preventDefault();
        
        const teacherId = document.getElementById("eval-teacher-id").value;
        const year = document.getElementById("eval-year").value;
        const semester = document.getElementById("eval-semester").value;
        
        if (!teacherId) {
            this.showToast("Harap pilih guru yang akan dinilai!", "warning");
            document.getElementById("eval-teacher-id").focus();
            return;
        }

        const stats = this.calculateEvaluationProgress();
        if (stats.answered < 14) {
            this.showToast(`Kuesioner belum lengkap! Anda baru mengisi ${stats.answered} dari 14 indikator. Harap periksa semua kompetensi dan berikan nilai.`, "warning");
            
            // Find which step is missing a radio input to direct user
            const form = document.getElementById("evaluation-form");
            const formData = new FormData(form);
            
            // Map keys to steps
            const stepMap = {
                1: ["q_pedagogik_1", "q_pedagogik_2", "q_pedagogik_3", "q_pedagogik_4", "q_pedagogik_5"],
                2: ["q_kepribadian_1", "q_kepribadian_2", "q_kepribadian_3"],
                3: ["q_sosial_1", "q_sosial_2", "q_sosial_3"],
                4: ["q_profesional_1", "q_profesional_2", "q_profesional_3"]
            };
            
            for (let s = 1; s <= 4; s++) {
                const stepKeys = stepMap[s];
                const hasUnanswered = stepKeys.some(key => formData.get(key) === null);
                if (hasUnanswered) {
                    this.goToStep(s);
                    break;
                }
            }
            return;
        }
        
        const teacher = state.teachers.find(t => t.id === teacherId);
        if (!teacher) return;

        // Check if an evaluation already exists for this teacher in this academic period
        const existingEvalIndex = state.evaluations.findIndex(ev => ev.teacherId === teacherId && ev.period === year && ev.semester === semester);
        if (existingEvalIndex !== -1) {
            if (!(await this.showConfirm("Penilaian Sudah Ada", `Evaluasi kinerja untuk ${teacher.name} pada periode ${year} - Semester ${semester} sudah ada di riwayat database. Apakah Anda ingin memperbaruinya (overwrite)?`))) {
                return;
            }
        }

        // Pull question scores
        const form = document.getElementById("evaluation-form");
        const formData = new FormData(form);
        const scores = {};
        
        const questionsKeys = [
            "q_pedagogik_1", "q_pedagogik_2", "q_pedagogik_3", "q_pedagogik_4", "q_pedagogik_5",
            "q_kepribadian_1", "q_kepribadian_2", "q_kepribadian_3",
            "q_sosial_1", "q_sosial_2", "q_sosial_3",
            "q_profesional_1", "q_profesional_2", "q_profesional_3"
        ];
        
        questionsKeys.forEach(key => {
            scores[key] = parseInt(formData.get(key));
        });

        const newEval = {
            id: existingEvalIndex !== -1 ? state.evaluations[existingEvalIndex].id : "ev_" + Date.now(),
            teacherId,
            teacherName: teacher.name,
            period: year,
            semester,
            scores,
            rawScore: stats.rawScore,
            maxScore: stats.maxScore,
            percentage: stats.percentage,
            predicate: stats.predicate,
            date: new Date().toISOString().slice(0, 10)
        };

        if (existingEvalIndex !== -1) {
            state.evaluations[existingEvalIndex] = newEval;
        } else {
            state.evaluations.push(newEval);
        }

        // Push evaluation to Supabase
        if (supabaseClient) {
            supabaseClient.from('evaluations')
                .upsert({
                    id: newEval.id,
                    teacher_id: newEval.teacherId,
                    teacher_name: newEval.teacherName,
                    period: newEval.period,
                    semester: newEval.semester,
                    scores: newEval.scores,
                    raw_score: newEval.rawScore,
                    max_score: newEval.maxScore,
                    percentage: newEval.percentage,
                    predicate: newEval.predicate,
                    date: newEval.date
                })
                .then(({ error }) => {
                    if (error) {
                        console.error("Gagal menyimpan evaluasi ke Supabase:", error);
                        this.showToast("Gagal menyimpan evaluasi ke cloud (Supabase), tersimpan secara lokal.", "warning");
                    } else {
                        console.log("Evaluasi berhasil disinkronkan ke Supabase.");
                    }
                });
        }

        this.saveDatabaseLocalOnly();
        this.renderDashboard();
        this.renderHistoryTable();
        
        this.showToast(`Penilaian kinerja untuk ${teacher.name} berhasil disimpan!`, "success");
        this.switchTab("history");
    },

    // ==========================================================================
    // HISTORY & DETAILED REPORTS
    // ==========================================================================
    renderHistoryTable() {
        const searchVal = document.getElementById("history-search").value.toLowerCase();
        const filterPeriod = document.getElementById("history-filter-period").value;
        const filterPredicate = document.getElementById("history-filter-predicate").value;
        const tableBody = document.getElementById("history-table-body");
        
        tableBody.innerHTML = "";
        
        const filteredEvals = state.evaluations.filter(ev => {
            const matchesSearch = ev.teacherName.toLowerCase().includes(searchVal);
            const matchesPeriod = filterPeriod === "all" || ev.period === filterPeriod;
            const matchesPredicate = filterPredicate === "all" || ev.predicate === filterPredicate;
            return matchesSearch && matchesPeriod && matchesPredicate;
        });

        // Sort by date descending
        filteredEvals.sort((a,b) => b.date.localeCompare(a.date));

        if (filteredEvals.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="8" class="text-center text-muted">Tidak ada riwayat penilaian ditemukan.</td>
                </tr>
            `;
            return;
        }

        filteredEvals.forEach(ev => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td><strong>${ev.teacherName}</strong></td>
                <td>${ev.period}</td>
                <td>Semester ${ev.semester}</td>
                <td><code>${ev.rawScore} / ${ev.maxScore}</code></td>
                <td><strong>${ev.percentage.toFixed(1)}%</strong></td>
                <td><span class="badge ${this.getPredicateBadgeClass(ev.predicate)}">${ev.predicate}</span></td>
                <td>${this.formatDateIndo(ev.date)}</td>
                <td>
                    <div class="flex-buttons-row" style="gap: 8px;">
                        <button class="btn btn-primary-outline" style="padding: 6px 12px; font-size:12px;" onclick="app.viewReport('${ev.id}')">
                            <i class="ph-bold ph-file-text"></i> Laporan
                        </button>
                        <button class="btn btn-danger" style="padding: 6px 12px; font-size:12px;" onclick="app.deleteEvaluation('${ev.id}')">
                            <i class="ph-bold ph-trash"></i> Hapus
                        </button>
                    </div>
                </td>
            `;
            tableBody.appendChild(tr);
        });
    },

    getPredicateBadgeClass(pred) {
        if (pred === "Sangat Baik") return "badge-success";
        if (pred === "Baik") return "badge-success";
        if (pred === "Cukup" || pred === "Sedang") return "badge-warning";
        return "badge-danger";
    },

    formatDateIndo(dateStr) {
        if (!dateStr) return "-";
        const parts = dateStr.split("-");
        if (parts.length !== 3) return dateStr;
        
        const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
        return `${parts[2]} ${months[parseInt(parts[1]) - 1]} ${parts[0]}`;
    },

    async deleteEvaluation(id) {
        if (await this.showConfirm("Hapus Penilaian", "Apakah Anda yakin ingin menghapus arsip penilaian ini? Aksi ini akan menghapus permanen data kinerja ini.", true)) {
            state.evaluations = state.evaluations.filter(ev => ev.id !== id);
            
            // Delete from Supabase
            if (supabaseClient) {
                supabaseClient.from('evaluations')
                    .delete()
                    .eq('id', id)
                    .then(({ error }) => {
                        if (error) console.error("Gagal menghapus evaluasi di Supabase:", error);
                    });
            }

            this.saveDatabaseLocalOnly();
            this.renderHistoryTable();
            this.renderDashboard();
            this.showToast("Arsip penilaian berhasil dihapus.", "info");
        }
    },

    viewReport(evaluationId) {
        const ev = state.evaluations.find(e => e.id === evaluationId);
        if (!ev) return;
        
        const teacher = state.teachers.find(t => t.id === ev.teacherId);
        if (!teacher) {
            this.showToast("Data induk guru ini sudah terhapus di database. Tidak dapat menampilkan laporan terstruktur.", "error");
            return;
        }

        // Fill Metadata
        document.getElementById("rep-teacher-name").textContent = teacher.name;
        document.getElementById("rep-teacher-nip").textContent = teacher.nip;
        document.getElementById("rep-teacher-subject").textContent = teacher.subject;
        document.getElementById("rep-teacher-grade").textContent = teacher.grade;
        document.getElementById("rep-teacher-status").textContent = teacher.status;

        document.getElementById("rep-principal-name").textContent = state.settings.principalName;
        document.getElementById("rep-principal-nip").textContent = state.settings.principalNip;
        document.getElementById("rep-period").textContent = `${ev.period} (${ev.semester})`;
        document.getElementById("rep-date").textContent = this.formatDateIndo(ev.date);

        // Signatures values
        document.getElementById("rep-sig-teacher-name").textContent = teacher.name;
        document.getElementById("rep-sig-teacher-nip").textContent = `NIP. ${teacher.nip}`;
        document.getElementById("rep-sig-date").textContent = this.formatDateIndo(ev.date);
        document.getElementById("rep-sig-principal-name").textContent = state.settings.principalName;
        document.getElementById("rep-sig-principal-nip").textContent = `NIP. ${state.settings.principalNip}`;

        // Calculations & Recommendation Builder
        document.getElementById("rep-raw-score").textContent = `${ev.rawScore} / ${ev.maxScore}`;
        document.getElementById("rep-percent-score").textContent = `${ev.percentage.toFixed(1)}%`;
        
        const repPredicate = document.getElementById("rep-predicate");
        repPredicate.textContent = ev.predicate;
        repPredicate.className = this.getPredicateBadgeClass(ev.predicate);

        // Fill Indicators breakdown table
        const tbody = document.getElementById("rep-indicators-body");
        tbody.innerHTML = "";

        // Competency scores helper array for Radar Chart
        const radarData = {
            pedagogik: 0,
            kepribadian: 0,
            sosial: 0,
            profesional: 0
        };

        let pedSum = 0, kepSum = 0, sosSum = 0, profSum = 0;

        // Group rows rendering helper
        const appendCompetencyGroupRows = (compName, codePrefix, count, weightStr, scoreTracker) => {
            // Group header row
            const grpTr = document.createElement("tr");
            grpTr.className = "comp-group-row";
            grpTr.innerHTML = `
                <td colspan="2">${compName.toUpperCase()}</td>
                <td colspan="2"></td>
                <td>Bobot: ${weightStr}</td>
            `;
            tbody.appendChild(grpTr);

            let subtotal = 0;
            for (let i = 1; i <= count; i++) {
                const key = `q_${compName.toLowerCase()}_${i}`;
                const score = ev.scores[key] || 0;
                subtotal += score;
                
                // Fetch description hint based on score
                const textDesc = INDICATORS[compName.toLowerCase()][i-1].text;
                let ratingText = "";
                if (score === 4) ratingText = "Sangat Baik: Guru menunjukkan pemenuhan kriteria secara konsisten dan proaktif.";
                else if (score === 3) ratingText = "Baik: Guru memenuhi indikator dengan konsisten.";
                else if (score === 2) ratingText = "Cukup: Kriteria dipenuhi namun belum konsisten.";
                else ratingText = "Kurang: Guru belum menunjukkan penguasaan atau tindakan nyata.";

                const tr = document.createElement("tr");
                tr.innerHTML = `
                    <td class="text-center">${codePrefix}${i}</td>
                    <td>${textDesc}</td>
                    <td class="text-center fw-medium">${score}</td>
                    <td class="text-muted">${ratingText}</td>
                    <td class="text-center">${((score/4)*100).toFixed(0)}%</td>
                `;
                tbody.appendChild(tr);
            }
            
            // Return average (out of 4)
            return subtotal / count;
        };

        // Render groups and track averages
        pedSum = appendCompetencyGroupRows("Pedagogik", "P", 5, "30%", radarData);
        kepSum = appendCompetencyGroupRows("Kepribadian", "K", 3, "25%", radarData);
        sosSum = appendCompetencyGroupRows("Sosial", "S", 3, "20%", radarData);
        profSum = appendCompetencyGroupRows("Profesional", "PR", 3, "25%", radarData);

        // Map computed raw averages to radarData (scale 1-4 converted to percentages or raw 1-4)
        radarData.pedagogik = pedSum;
        radarData.kepribadian = kepSum;
        radarData.sosial = sosSum;
        radarData.profesional = profSum;

        // Recommendations dynamic compilation
        let weakCompetency = "Pedagogik";
        let lowestAverage = pedSum;

        if (kepSum < lowestAverage) { weakCompetency = "Kepribadian"; lowestAverage = kepSum; }
        if (sosSum < lowestAverage) { weakCompetency = "Sosial"; lowestAverage = sosSum; }
        if (profSum < lowestAverage) { weakCompetency = "Profesional"; lowestAverage = profSum; }

        let recText = "";
        if (ev.predicate === "Sangat Baik") {
            recText = "Kinerja guru sangat luar biasa dan melampaui standar pengajaran nasional. Disarankan untuk membagikan praktek baik (best practices) kepada guru sejawat lainnya di lingkungan SMP Tunas Hidup Harapan Kita serta diprioritaskan untuk memimpin proyek pengembangan akademik sekolah.";
        } else if (ev.predicate === "Baik") {
            recText = `Kinerja guru konsisten dan memenuhi seluruh standar pembelajaran dengan sangat baik. Untuk pengembangan karir berkelanjutan, disarankan guru memperkuat aspek "${weakCompetency}" (yang mencatat nilai relatif terendah) dan mengikuti program MGMP untuk pemanfaatan media ajar mutakhir.`;
        } else if (ev.predicate === "Cukup" || ev.predicate === "Sedang") {
            recText = `Secara keseluruhan kinerja guru dinilai cukup, namun diperlukan pembenahan terstruktur pada beberapa bidang utama. Kepala Sekolah menyarankan fokus perbaikan intensif pada kompetensi "${weakCompetency}". Guru wajib berkonsultasi dengan koordinator kurikulum untuk menyusun ulang materi ajar dan rancangan RPP.`;
        } else {
            recText = `PENTING: Kinerja guru berada di bawah standar minimum yang dipersyaratkan. Kepala Sekolah akan mengadakan agenda Supervisi Klinis khusus dalam 1 bulan ke depan. Guru disarankan mendapat pendampingan (mentoring) dari guru senior khususnya dalam kompetensi "${weakCompetency}".`;
        }
        document.getElementById("rep-recommendations").textContent = recText;

        // Render Radar Chart
        this.renderRadarChart(radarData);

        // Open Modal
        document.getElementById("report-modal").classList.add("active");
    },

    renderRadarChart(data) {
        const ctx = document.getElementById("chart-report-radar").getContext("2d");
        
        // Destroy existing chart to prevent garbage canvas overlap bugs
        if (reportRadarChart) {
            reportRadarChart.destroy();
        }

        const isDarkMode = document.body.classList.contains("theme-dark");
        const gridColor = isDarkMode ? "#334155" : "#cbd5e1";
        const labelColor = "#0f172a"; // Keep dark for report document which is locked on white paper bg

        reportRadarChart = new Chart(ctx, {
            type: 'radar',
            data: {
                labels: ['Pedagogik', 'Kepribadian', 'Sosial', 'Profesional'],
                datasets: [{
                    label: 'Capaian Skor Rata-rata (Skala 1-4)',
                    data: [data.pedagogik, data.kepribadian, data.sosial, data.profesional],
                    backgroundColor: 'rgba(16, 185, 129, 0.2)',
                    borderColor: '#059669',
                    pointBackgroundColor: '#047857',
                    pointBorderColor: '#fff',
                    pointHoverBackgroundColor: '#fff',
                    pointHoverBorderColor: '#059669',
                    borderWidth: 3
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    r: {
                        angleLines: {
                            color: gridColor
                        },
                        grid: {
                            color: gridColor
                        },
                        pointLabels: {
                            color: labelColor,
                            font: {
                                family: 'Outfit',
                                size: 12,
                                weight: '600'
                            }
                        },
                        min: 0,
                        max: 4,
                        ticks: {
                            stepSize: 1,
                            color: '#475569',
                            backdropColor: 'transparent'
                        }
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
    },

    // ==========================================================================
    // DASHBOARD RENDERING & STATS
    // ==========================================================================
    renderDashboard() {
        const totalTeachers = state.teachers.length;
        
        // Count evaluated teachers in current period (or overall unique)
        // Let's filter unique evaluated teachers
        const uniqueEvaluated = new Set(state.evaluations.map(ev => ev.teacherId));
        const evaluatedCount = uniqueEvaluated.size;
        const pendingCount = Math.max(0, totalTeachers - evaluatedCount);
        
        // Calculate average score percentage
        let avgScore = 0;
        if (state.evaluations.length > 0) {
            const sum = state.evaluations.reduce((acc, ev) => acc + ev.percentage, 0);
            avgScore = sum / state.evaluations.length;
        }

        // Write stats to DOM
        document.getElementById("stat-total-teachers").textContent = totalTeachers;
        document.getElementById("stat-evaluated-teachers").textContent = evaluatedCount;
        document.getElementById("stat-pending-teachers").textContent = pendingCount;
        document.getElementById("stat-avg-score").textContent = `${avgScore.toFixed(1)}%`;

        // Render Dashboard Tables
        this.renderDashboardRecentTable();
        
        // Render Charts
        this.renderDashboardCharts();
    },

    renderDashboardRecentTable() {
        const container = document.getElementById("dashboard-recent-evals");
        container.innerHTML = "";
        
        if (state.evaluations.length === 0) {
            container.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center text-muted">Belum ada riwayat penilaian.</td>
                </tr>
            `;
            return;
        }

        // Get 3 latest evaluations
        const sorted = [...state.evaluations].sort((a,b) => b.date.localeCompare(a.date)).slice(0, 3);
        
        sorted.forEach(ev => {
            const teacher = state.teachers.find(t => t.id === ev.teacherId) || { subject: "-" };
            
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td><strong>${ev.teacherName}</strong></td>
                <td>${teacher.subject}</td>
                <td>${ev.period} (${ev.semester})</td>
                <td><strong>${ev.percentage.toFixed(1)}%</strong></td>
                <td><span class="badge ${this.getPredicateBadgeClass(ev.predicate)}">${ev.predicate}</span></td>
                <td>
                    <button class="btn btn-secondary" style="padding: 4px 10px; font-size:11px;" onclick="app.viewReport('${ev.id}')">
                        <i class="ph-bold ph-eye"></i> Detail
                    </button>
                </td>
            `;
            container.appendChild(tr);
        });
    },

    renderDashboardCharts() {
        // Run safely only if the panel is active and canvas is visible
        if (state.activeTab !== "dashboard") return;

        const isDarkMode = document.body.classList.contains("theme-dark");
        const gridColor = isDarkMode ? "#233554" : "#e2e8f0";
        const labelColor = isDarkMode ? "#94a3b8" : "#64748b";
        const titleColor = isDarkMode ? "#f8fafc" : "#0f172a";

        // Chart 1: Competency Bar Chart
        // Calculate average percentages for each competency across all evaluations
        let pedAvg = 0, kepAvg = 0, sosAvg = 0, profAvg = 0;
        
        if (state.evaluations.length > 0) {
            let pedSum = 0, kepSum = 0, sosSum = 0, profSum = 0;
            state.evaluations.forEach(ev => {
                // pedagogik (5 items, max 20)
                const p = (ev.scores.q_pedagogik_1 + ev.scores.q_pedagogik_2 + ev.scores.q_pedagogik_3 + ev.scores.q_pedagogik_4 + ev.scores.q_pedagogik_5) / 5;
                // kepribadian (3 items, max 12)
                const k = (ev.scores.q_kepribadian_1 + ev.scores.q_kepribadian_2 + ev.scores.q_kepribadian_3) / 3;
                // sosial (3 items, max 12)
                const s = (ev.scores.q_sosial_1 + ev.scores.q_sosial_2 + ev.scores.q_sosial_3) / 3;
                // profesional (3 items, max 12)
                const pr = (ev.scores.q_profesional_1 + ev.scores.q_profesional_2 + ev.scores.q_profesional_3) / 3;
                
                pedSum += (p / 4) * 100;
                kepSum += (k / 4) * 100;
                sosSum += (s / 4) * 100;
                profSum += (pr / 4) * 100;
            });
            
            const count = state.evaluations.length;
            pedAvg = pedSum / count;
            kepAvg = kepSum / count;
            sosAvg = sosSum / count;
            profAvg = profSum / count;
        }

        const barCtx = document.getElementById("chart-competency").getContext("2d");
        if (competencyBarChart) competencyBarChart.destroy();
        
        competencyBarChart = new Chart(barCtx, {
            type: 'bar',
            data: {
                labels: ['Pedagogik', 'Kepribadian', 'Sosial', 'Profesional'],
                datasets: [{
                    label: 'Skor Capaian (%)',
                    data: [pedAvg.toFixed(1), kepAvg.toFixed(1), sosAvg.toFixed(1), profAvg.toFixed(1)],
                    backgroundColor: [
                        'rgba(16, 185, 129, 0.85)', // Emerald
                        'rgba(59, 130, 246, 0.85)', // Blue
                        'rgba(245, 158, 11, 0.85)', // Amber
                        'rgba(139, 92, 246, 0.85)'  // Violet
                    ],
                    borderRadius: 6,
                    maxBarThickness: 40
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        min: 0,
                        max: 100,
                        grid: { color: gridColor },
                        ticks: { color: labelColor }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { color: labelColor }
                    }
                }
            }
        });

        // Chart 2: Predicate Doughnut Chart
        // Count distribution of predicates
        const predicates = {
            "Sangat Baik": 0,
            "Baik": 0,
            "Cukup": 0,
            "Sedang": 0,
            "Kurang": 0
        };
        
        state.evaluations.forEach(ev => {
            if (predicates[ev.predicate] !== undefined) {
                predicates[ev.predicate]++;
            }
        });

        const doughnutCtx = document.getElementById("chart-predicate").getContext("2d");
        if (predicateDoughnutChart) predicateDoughnutChart.destroy();

        predicateDoughnutChart = new Chart(doughnutCtx, {
            type: 'doughnut',
            data: {
                labels: ['Sangat Baik', 'Baik', 'Cukup', 'Sedang', 'Kurang'],
                datasets: [{
                    data: [
                        predicates["Sangat Baik"],
                        predicates["Baik"],
                        predicates["Cukup"],
                        predicates["Sedang"],
                        predicates["Kurang"]
                    ],
                    backgroundColor: [
                        '#10b981', // Sangat baik - Emerald
                        '#34d399', // Baik - Light Emerald
                        '#f59e0b', // Cukup - Amber
                        '#fbbf24', // Sedang - Yellow
                        '#ef4444'  // Kurang - Red
                    ],
                    borderWidth: isDarkMode ? 2 : 1,
                    borderColor: isDarkMode ? '#152238' : '#ffffff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            color: labelColor,
                            font: { family: 'Inter', size: 11 }
                        }
                    }
                },
                cutout: '65%'
            }
        });
    }
};
