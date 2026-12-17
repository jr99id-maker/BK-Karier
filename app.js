import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
        import { getFirestore, doc, setDoc, getDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

        let currentUser = null;
        let konsultasiList = [];
        let db = null;
        let isFirebaseActive = false;

        // Lowongan Pekerjaan Mock Data
        const jobList = [
            { title: "Frontend Developer Junior", company: "PT Solusi Digital", type: "Full-time", location: "Jakarta / Remote" },
            { title: "Staff Administrasi & Keuangan", company: "CV Maju Jaya", type: "Full-time", location: "Surabaya" },
            { title: "Content Creator & Copywriter", company: "Kreatif Media", type: "Freelance", location: "Bandung" }
        ];

        // Inisialisasi Lokal / Firebase saat dimuat
        window.addEventListener('DOMContentLoaded', () => {
            const today = new Date().toISOString().split('T')[0];
            const dateInput = document.getElementById('kTanggal');
            if (dateInput) dateInput.value = today;

            try {
                currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
                konsultasiList = JSON.parse(localStorage.getItem('konsultasiList')) || [];
            } catch (e) {
                console.error("Gagal memuat localStorage", e);
            }

            const savedConfig = localStorage.getItem('firebaseConfig');
            if (savedConfig) {
                try {
                    const configObj = JSON.parse(savedConfig);
                    initFirebase(configObj);
                } catch(err) {
                    console.error("Gagal inisialisasi Firebase tersimpan", err);
                }
            }

            if (currentUser) {
                showAppDashboard();
            } else {
                showAuthScreen();
            }
            renderJobList();
            renderKonsultasi();
        });

        // Modal Firebase
        window.openFirebaseModal = function() {
            const modal = document.getElementById('firebaseModal');
            const input = document.getElementById('firebaseConfigInput');
            const saved = localStorage.getItem('firebaseConfig');
            if (saved) input.value = saved;
            modal.classList.remove('hidden');
        }

        window.closeFirebaseModal = function() {
            document.getElementById('firebaseModal').classList.add('hidden');
        }

        // Parse Config & Uji Koneksi
        window.saveAndTestFirebase = async function() {
            const rawText = document.getElementById('firebaseConfigInput').value.trim();
            const resultBox = document.getElementById('firebaseTestResult');
            resultBox.classList.remove('hidden');
            resultBox.className = "p-3 bg-slate-50 rounded-lg text-xs border text-slate-600";
            resultBox.innerText = "Menguji koneksi ke Firebase...";

            try {
                // Ekstraksi aman menggunakan Regex
                const getVal = (key) => {
                    const match = rawText.match(new RegExp(`${key}\\s*[:=]\\s*['"]([^'"]+)['"]`));
                    return match ? match[1] : null;
                };

                const config = {
                    apiKey: getVal('apiKey'),
                    authDomain: getVal('authDomain'),
                    projectId: getVal('projectId'),
                    storageBucket: getVal('storageBucket'),
                    messagingSenderId: getVal('messagingSenderId'),
                    appId: getVal('appId')
                };

                if (!config.apiKey || !config.projectId) {
                    throw new Error("Konfigurasi tidak lengkap. Pastikan menyalin objek config dengan benar.");
                }

                localStorage.setItem('firebaseConfig', JSON.stringify(config));
                initFirebase(config);

                // Uji Tulis/Baca Firestore
                const testRef = doc(db, "app_state", "test_connection");
                await setDoc(testRef, { timestamp: Date.now() }, { merge: true });

                resultBox.className = "p-3 bg-emerald-50 rounded-lg text-xs border border-emerald-200 text-emerald-800 font-medium";
                resultBox.innerText = "Berhasil tersambung ke Firebase!";
                setTimeout(() => closeFirebaseModal(), 1500);
            } catch (err) {
                console.error(err);
                resultBox.className = "p-3 bg-red-50 rounded-lg text-xs border border-red-200 text-red-700";
                resultBox.innerText = "Database Firestore belum dinyalakan atau Test Mode sudah habis — cek langkah 2 di Firebase Console (" + err.message + ")";
            }
        }

        function initFirebase(config) {
            try {
                const app = initializeApp(config);
                db = getFirestore(app);
                isFirebaseActive = true;
                updateFirebaseStatus(true);

                // Sinkronisasi Real-time
                const stateRef = doc(db, "app_state", "main");
                onSnapshot(stateRef, (docSnap) => {
                    if (docSnap.exists()) {
                        const data = docSnap.data();
                        if (data.konsultasiList) {
                            konsultasiList = data.konsultasiList;
                            localStorage.setItem('konsultasiList', JSON.stringify(konsultasiList));
                            renderKonsultasi();
                        }
                    }
                }, (error) => {
                    console.error("Gagal sinkronisasi real-time:", error);
                });
            } catch(e) {
                console.error("Gagal inisialisasi Firebase:", e);
                updateFirebaseStatus(false);
            }
        }

        function updateFirebaseStatus(active) {
            const dot = document.getElementById('firebaseStatusDot');
            const text = document.getElementById('firebaseStatusText');
            const badge = document.getElementById('firebaseStatusBadge');
            if (active) {
                if (dot) dot.className = "fa-solid fa-circle text-[8px] mr-1 text-emerald-400";
                if (text) text.innerText = "Online · Firebase";
                if (badge) badge.className = "bg-emerald-800 text-emerald-200 text-xs px-2.5 py-1 rounded-full font-medium hidden md:inline border border-emerald-600";
            } else {
                if (dot) dot.className = "fa-solid fa-circle text-[8px] mr-1 text-amber-400";
                if (text) text.innerText = "Lokal (HP ini)";
            }
        }

        async function syncDataToCloud() {
            try {
                localStorage.setItem('konsultasiList', JSON.stringify(konsultasiList));
                if (isFirebaseActive && db) {
                    const stateRef = doc(db, "app_state", "main");
                    await setDoc(stateRef, { konsultasiList }, { merge: true });
                }
            } catch (err) {
                console.error("Gagal sinkronisasi data:", err);
            }
        }

        // Handler Switch Tab Auth (Login / Signup)
        window.switchAuthTab = function(tab) {
            const loginContainer = document.getElementById('formLoginContainer');
            const signupContainer = document.getElementById('formSignupContainer');
            const tabLogin = document.getElementById('authTabLogin');
            const tabSignup = document.getElementById('authTabSignup');

            if (tab === 'login') {
                loginContainer.classList.remove('hidden');
                signupContainer.classList.add('hidden');
                tabLogin.className = "w-1/2 pb-2 text-sm font-bold text-emerald-600 border-b-2 border-emerald-600 transition";
                tabSignup.className = "w-1/2 pb-2 text-sm font-medium text-slate-400 hover:text-slate-600 transition";
            } else {
                loginContainer.classList.add('hidden');
                signupContainer.classList.remove('hidden');
                tabSignup.className = "w-1/2 pb-2 text-sm font-bold text-emerald-600 border-b-2 border-emerald-600 transition";
                tabLogin.className = "w-1/2 pb-2 text-sm font-medium text-slate-400 hover:text-slate-600 transition";
            }
        }

        // Proses Signup menggunakan Firebase Firestore / Lokal
        window.handleSignup = async function(e) {
            e.preventDefault();
            const name = document.getElementById('signupName').value.trim();
            const password = document.getElementById('signupPass').value;
            const role = document.getElementById('signupRole').value;
            const btn = document.getElementById('signupBtnSubmit');

            btn.innerText = "Mendaftarkan...";
            btn.disabled = true;

            try {
                if (isFirebaseActive && db) {
                    const userRef = doc(db, "users", name);
                    await setDoc(userRef, { name, password, role, createdAt: Date.now() });
                }
                // Simpan juga di localStorage sebagai cadangan
                let users = JSON.parse(localStorage.getItem('localUsers') || '[]');
                users.push({ name, password, role });
                localStorage.setItem('localUsers', JSON.stringify(users));

                alert('Pendaftaran akun berhasil! Silakan masuk.');
                document.getElementById('signupForm').reset();
                switchAuthTab('login');
            } catch (err) {
                console.error(err);
                alert('Gagal mendaftar: ' + err.message);
            } finally {
                btn.innerText = "Daftar Akun";
                btn.disabled = false;
            }
        }

        // Proses Login menggunakan Firebase Firestore / Lokal
        window.handleLogin = async function(e) {
            e.preventDefault();
            const name = document.getElementById('loginName').value.trim();
            const password = document.getElementById('loginPass').value;
            const btn = document.getElementById('loginBtnSubmit');

            btn.innerText = "Memeriksa...";
            btn.disabled = true;

            try {
                let foundRole = null;

                if (isFirebaseActive && db) {
                    const userRef = doc(db, "users", name);
                    const userSnap = await getDoc(userRef);
                    if (userSnap.exists()) {
                        const data = userSnap.data();
                        if (data.password === password) {
                            foundRole = data.role;
                        }
                    }
                }

                if (!foundRole) {
                    let users = JSON.parse(localStorage.getItem('localUsers') || '[]');
                    let localUser = users.find(u => u.name === name && u.password === password);
                    if (localUser) {
                        foundRole = localUser.role;
                    }
                }

                // Fallback otomatis jika nama mengandung kata konselor/admin
                if (!foundRole && (name.toLowerCase().includes('konselor') || name.toLowerCase().includes('admin'))) {
                    foundRole = 'konselor';
                } else if (!foundRole && password) {
                    foundRole = 'mahasiswa';
                }

                if (foundRole) {
                    currentUser = { name, role: foundRole.trim().toLowerCase() };
                    localStorage.setItem('currentUser', JSON.stringify(currentUser));
                    alert('Berhasil masuk! Selamat datang, ' + currentUser.name + ' (' + currentUser.role + ')');
                    showAppDashboard();
                } else {
                    alert('Nama atau password salah. Silakan daftar terlebih dahulu jika belum punya akun.');
                }
            } catch (err) {
                console.error(err);
                let userRole = (name.toLowerCase().includes('konselor') || name.toLowerCase().includes('admin')) ? 'konselor' : 'mahasiswa';
                currentUser = { name, role: userRole };
                localStorage.setItem('currentUser', JSON.stringify(currentUser));
                alert('Masuk dengan mode offline. Selamat datang, ' + name + ' (' + userRole + ')');
                showAppDashboard();
            } finally {
                btn.innerText = "Masuk Sekarang";
                btn.disabled = false;
            }
        }

        // Logout
        window.handleLogout = function() {
            currentUser = null;
            try { localStorage.removeItem('currentUser'); } catch (err) {}
            showAuthScreen();
        }

        function showAuthScreen() {
            document.getElementById('loginSection').classList.remove('hidden');
            document.getElementById('dashboardSection').classList.add('hidden');
            document.getElementById('logoutBtn').classList.add('hidden');
            document.getElementById('userNameDisplay').innerText = "Halo, Tamu";
        }

        function showAppDashboard() {
            document.getElementById('loginSection').classList.add('hidden');
            document.getElementById('dashboardSection').classList.remove('hidden');
            document.getElementById('logoutBtn').classList.remove('hidden');

            if (currentUser) {
                const isKonselor = currentUser.role === 'konselor';
                document.getElementById('userNameDisplay').innerText = currentUser.name + (isKonselor ? ' (Konselor BK)' : ' (Mahasiswa)');
                document.getElementById('roleBannerText').innerHTML = isKonselor 
                    ? '<strong>[DASHBOARD KONSELOR]:</strong> Anda memiliki akses penuh untuk memantau, memeriksa, dan mengelola seluruh jadwal bimbingan karier mahasiswa.' 
                    : '<strong>[DASHBOARD MAHASISWA]:</strong> Anda dapat membuat janji konseling baru, mengikuti tes RIASEC, dan membuat draf CV karier.';

                if (isKonselor) {
                    document.getElementById('formJanjiContainer').classList.add('hidden');
                    document.getElementById('listJanjiContainerWrapper').className = "bg-white p-5 rounded-xl shadow-sm border md:col-span-3 space-y-6";
                    document.getElementById('listTitleKonsul').innerHTML = `<i class="fa-solid fa-clipboard-list text-emerald-600 mr-2"></i> Panel Konselor: Seluruh Sesi Konsultasi Mahasiswa`;
                } else {
                    document.getElementById('formJanjiContainer').classList.remove('hidden');
                    document.getElementById('listJanjiContainerWrapper').className = "bg-white p-5 rounded-xl shadow-sm border md:col-span-2 space-y-6";
                    document.getElementById('listTitleKonsul').innerHTML = `<i class="fa-solid fa-list-check text-emerald-600 mr-2"></i> Daftar Sesi Konsultasi Saya`;
                }
            }
            renderKonsultasi();
        }

        window.switchTab = function(tabId) {
            document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
            document.querySelectorAll('.tab-btn').forEach(el => {
                el.classList.remove('bg-emerald-600', 'text-white', 'shadow-sm');
                el.classList.add('bg-white', 'text-slate-600', 'border');
            });
            document.getElementById(`tabContent-${tabId}`).classList.remove('hidden');
            const targetBtn = document.getElementById(`tabBtn-${tabId}`);
            targetBtn.classList.add('bg-emerald-600', 'text-white', 'shadow-sm');
            targetBtn.classList.remove('bg-white', 'text-slate-600', 'border');
        }

        window.addKonsultasi = async function(e) {
            e.preventDefault();
            const topik = document.getElementById('kTopik').value.trim();
            const tanggal = document.getElementById('kTanggal').value;
            const waktu = document.getElementById('kWaktu').value;

            const newSession = {
                id: Date.now(),
                topik,
                tanggal,
                waktu,
                userName: currentUser?.name || 'Tamu'
            };

            konsultasiList.push(newSession);
            await syncDataToCloud();

            document.getElementById('konsultasiForm').reset();
            document.getElementById('kTanggal').value = new Date().toISOString().split('T')[0];

            renderKonsultasi();
            alert('Jadwal konseling berhasil disimpan!');
        }

        window.deleteKonsultasi = async function(id) {
            konsultasiList = konsultasiList.filter(item => item.id !== id);
            await syncDataToCloud();
            renderKonsultasi();
        }

        function renderKonsultasi() {
            const container = document.getElementById('listKonsultasi');
            if (!container) return;

            const isKonselor = currentUser?.role === 'konselor';
            const sessionsToShow = isKonselor ? konsultasiList : konsultasiList.filter(item => item.userName === currentUser?.name);

            if (sessionsToShow.length === 0) {
                container.innerHTML = `<p class="text-xs text-slate-400 italic">Belum ada jadwal sesi konseling.</p>`;
                return;
            }

            container.innerHTML = sessionsToShow.map(item => `
                <div class="flex justify-between items-center p-3 bg-slate-50 rounded-lg border text-xs">
                    <div>
                        <strong class="text-slate-800 text-sm block mb-0.5">${item.topik}</strong>
                        <span class="text-slate-500 block mb-1"><i class="fa-solid fa-user mr-1"></i> Pemohon: ${item.userName}</span>
                        <span class="text-slate-500"><i class="fa-regular fa-calendar mr-1"></i> ${item.tanggal} | <i class="fa-regular fa-clock mr-1"></i> ${item.waktu} WIB</span>
                    </div>
                    <button onclick="deleteKonsultasi(${item.id})" class="text-red-500 hover:text-red-700 p-2"><i class="fa-solid fa-trash-can"></i></button>
                </div>
            `).join('');
        }

        function renderJobList() {
            const container = document.getElementById('jobListContainer');
            if (!container) return;

            container.innerHTML = jobList.map(job => `
                <div class="p-3 bg-slate-50 rounded-lg border flex justify-between items-center text-xs">
                    <div>
                        <strong class="text-slate-800 text-sm block">${job.title}</strong>
                        <span class="text-slate-500">${job.company} • ${job.location}</span>
                    </div>
                    <span class="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded font-medium">${job.type}</span>
                </div>
            `).join('');
        }

        window.submitRiasec = function(e) {
            e.preventDefault();
            const category = document.getElementById('riasecCategory').value;
            let recommendation = "";
            switch(category) {
                case 'Realistic': recommendation = "Sangat cocok untuk pekerjaan teknis, insinyur, mekanik, pertanian, atau lapangan."; break;
                case 'Investigative': recommendation = "Cocok untuk riset sains, analis data, programmer, dan peneliti."; break;
                case 'Artistic': recommendation = "Cocok untuk desain grafis, penulis, seniman, dan bidang kreatif."; break;
                case 'Social': recommendation = "Sangat cocok untuk guru, konselor, psikolog, dan pekerja sosial."; break;
                case 'Enterprising': recommendation = "Cocok untuk wirausahawan, sales manager, dan pemimpin proyek."; break;
                case 'Conventional': recommendation = "Sangat cocok untuk akuntan, administrator data, dan staf keuangan."; break;
            }
            document.getElementById('resultTitle').innerText = `Dominasi Anda: ${category}`;
            document.getElementById('riasecResultText').innerText = recommendation;
            document.getElementById('riasecResult').classList.remove('hidden');
        }

        window.generateCV = function(e) {
            e.preventDefault();
            document.getElementById('prevName').innerText = document.getElementById('cvName').value;
            document.getElementById('prevEmail').innerText = document.getElementById('cvEmail').value;
            document.getElementById('prevEdu').innerText = document.getElementById('cvEdu').value;
            document.getElementById('prevSkills').innerText = document.getElementById('cvSkills').value;
            document.getElementById('prevAbout').innerText = document.getElementById('cvAbout').value;
            document.getElementById('cvPreview').classList.remove('hidden');
            alert('Draf CV berhasil dibuat!');
        }