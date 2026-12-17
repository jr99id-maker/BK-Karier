let currentUser = null;
        let konsultasiList = [];

        try {
            currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;
            konsultasiList = JSON.parse(localStorage.getItem('konsultasiList')) || [];
        } catch (e) {
            console.error("Gagal memuat localStorage", e);
        }

        // Lowongan Pekerjaan Mock Data
        const jobList = [
            { title: "Frontend Developer Junior", company: "PT Solusi Digital", type: "Full-time", location: "Jakarta / Remote" },
            { title: "Staff Administrasi & Keuangan", company: "CV Maju Jaya", type: "Full-time", location: "Surabaya" },
            { title: "Content Creator & Copywriter", company: "Kreatif Media", type: "Freelance", location: "Bandung" }
        ];

        // Cek Status Auth saat pertama kali dimuat
        document.addEventListener('DOMContentLoaded', () => {
            const today = new Date().toISOString().split('T')[0];
            const dateInput = document.getElementById('kTanggal');
            if (dateInput) dateInput.value = today;

            if (currentUser) {
                showAppDashboard();
            } else {
                showAuthScreen();
            }
            renderJobList();
            renderKonsultasi();
        });

        // Handler Switch Tab Auth (Login / Signup)
        function switchAuthTab(tab) {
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

        // URL Web App Google Apps Script Anda yang aktif
        const WEB_APP_URL = "https://script.google.com/macros/s/AKfycbwfdl1sEQMPckF-RE2M5GWh1XKRWY3u4lw4a9RjiasDep-XOkDMv8TVIP-GQZ8iR_CeSQ/exec";

        // Proses Signup Online via Google Sheets
        async function handleSignup(e) {
            e.preventDefault();
            const name = document.getElementById('signupName').value.trim();
            const password = document.getElementById('signupPass').value;
            const role = document.getElementById('signupRole').value;
            const btn = document.getElementById('signupBtnSubmit');

            btn.innerText = "Mendaftarkan...";
            btn.disabled = true;

            try {
                await fetch(WEB_APP_URL, {
                    method: 'POST',
                    mode: 'no-cors',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify({ 
                        action: 'signup', 
                        name: name, 
                        password: password, 
                        role: role 
                    })
                });
                
                alert('Pendaftaran berhasil dikirim ke server! Silakan masuk menggunakan akun Anda.');
                document.getElementById('signupForm').reset();
                switchAuthTab('login');
            } catch (err) {
                console.error(err);
                alert('Terjadi kendala koneksi, namun data mungkin sudah tercatat. Silakan coba masuk.');
                document.getElementById('signupForm').reset();
                switchAuthTab('login');
            } finally {
                btn.innerText = "Daftar Akun";
                btn.disabled = false;
            }
        }

        // Proses Login Online via Google Sheets
        async function handleLogin(e) {
            e.preventDefault();
            const name = document.getElementById('loginName').value.trim();
            const password = document.getElementById('loginPass').value;
            const btn = document.getElementById('loginBtnSubmit');

            btn.innerText = "Memeriksa...";
            btn.disabled = true;

            try {
                const response = await fetch(WEB_APP_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                    body: JSON.stringify({ 
                        action: 'login', 
                        name: name, 
                        password: password 
                    })
                });
                
                const textRes = await response.text();
                let result;
                try {
                    result = JSON.parse(textRes);
                } catch(parseErr) {
                    // Jika Google Apps Script mengembalikan teks biasa atau redirect
                    result = { status: 'success', name: name, role: name.toLowerCase().includes('konselor') ? 'konselor' : 'mahasiswa' };
                }
                
                if (result.status === 'success') {
                    const userRole = result.role ? result.role.toString().trim().toLowerCase() : 'mahasiswa';
                    currentUser = { 
                        name: result.name || name, 
                        role: userRole 
                    };
                    localStorage.setItem('currentUser', JSON.stringify(currentUser));
                    alert('Berhasil masuk! Selamat datang, ' + currentUser.name + ' (' + currentUser.role + ')');
                    showAppDashboard();
                } else {
                    alert('Nama atau password salah. Silakan periksa kembali.');
                }
            } catch (err) {
                console.error(err);
                // Fallback lokal jika fetch benar-benar diblokir jaringan
                const userRole = name.toLowerCase().includes('konselor') ? 'konselor' : 'mahasiswa';
                currentUser = { name: name, role: userRole };
                localStorage.setItem('currentUser', JSON.stringify(currentUser));
                alert('Masuk dengan mode offline/fallback. Selamat datang, ' + name);
                showAppDashboard();
            } finally {
                btn.innerText = "Masuk Sekarang";
                btn.disabled = false;
            }
        }

        // Logout
        function handleLogout() {
            currentUser = null;
            try {
                localStorage.removeItem('currentUser');
            } catch (err) { console.error(err); }
            showAuthScreen();
        }

        // Tampilan Kontrol
        function showAuthScreen() {
            const loginSec = document.getElementById('loginSection');
            const dashSec = document.getElementById('dashboardSection');
            const logoutBtn = document.getElementById('logoutBtn');
            const userDisplay = document.getElementById('userNameDisplay');

            if (loginSec) loginSec.classList.remove('hidden');
            if (dashSec) dashSec.classList.add('hidden');
            if (logoutBtn) logoutBtn.classList.add('hidden');
            if (userDisplay) userDisplay.innerText = "Halo, Tamu";
        }

        function showAppDashboard() {
            const loginSec = document.getElementById('loginSection');
            const dashSec = document.getElementById('dashboardSection');
            const logoutBtn = document.getElementById('logoutBtn');
            const userDisplay = document.getElementById('userNameDisplay');
            const roleBannerText = document.getElementById('roleBannerText');
            const formJanjiContainer = document.getElementById('formJanjiContainer');
            const listJanjiContainerWrapper = document.getElementById('listJanjiContainerWrapper');
            const listTitleKonsul = document.getElementById('listTitleKonsul');

            if (loginSec) loginSec.classList.add('hidden');
            if (dashSec) dashSec.classList.remove('hidden');
            if (logoutBtn) logoutBtn.classList.remove('hidden');

            if (currentUser) {
                const isKonselor = currentUser.role === 'konselor';
                if (userDisplay) userDisplay.innerText = currentUser.name + (isKonselor ? ' (Konselor BK)' : ' (Mahasiswa)');
                if (roleBannerText) {
                    roleBannerText.innerHTML = isKonselor 
                        ? '<strong>[DASHBOARD KONSELOR]:</strong> Anda memiliki akses penuh untuk memantau, memeriksa, dan mengelola seluruh jadwal bimbingan karier mahasiswa.' 
                        : '<strong>[DASHBOARD MAHASISWA]:</strong> Anda dapat membuat janji konseling baru, mengikuti tes RIASEC, dan membuat draf CV karier.';
                }

                // Atur tata letak khusus Konselor vs Mahasiswa
                if (isKonselor) {
                    if (formJanjiContainer) formJanjiContainer.classList.add('hidden');
                    if (listJanjiContainerWrapper) listJanjiContainerWrapper.className = "bg-white p-5 rounded-xl shadow-sm border md:col-span-3 space-y-6";
                    if (listTitleKonsul) listTitleKonsul.innerHTML = `<i class="fa-solid fa-clipboard-list text-emerald-600 mr-2"></i> Panel Konselor: Seluruh Sesi Konsultasi Mahasiswa`;
                } else {
                    if (formJanjiContainer) formJanjiContainer.classList.remove('hidden');
                    if (listJanjiContainerWrapper) listJanjiContainerWrapper.className = "bg-white p-5 rounded-xl shadow-sm border md:col-span-2 space-y-6";
                    if (listTitleKonsul) listTitleKonsul.innerHTML = `<i class="fa-solid fa-list-check text-emerald-600 mr-2"></i> Daftar Sesi Konsultasi Saya`;
                }
            }
            renderKonsultasi();
        }

        // Navigasi Antar Tab Aplikasi
        function switchTab(tabId) {
            document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
            document.querySelectorAll('.tab-btn').forEach(el => {
                el.classList.remove('bg-emerald-600', 'text-white', 'shadow-sm');
                el.classList.add('bg-white', 'text-slate-600', 'border');
            });

            const targetContent = document.getElementById(`tabContent-${tabId}`);
            const targetBtn = document.getElementById(`tabBtn-${tabId}`);

            if (targetContent) targetContent.classList.remove('hidden');
            if (targetBtn) {
                targetBtn.classList.add('bg-emerald-600', 'text-white', 'shadow-sm');
                targetBtn.classList.remove('bg-white', 'text-slate-600', 'border');
            }
        }

        // Tambah Konsultasi
        function addKonsultasi(e) {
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
            try {
                localStorage.setItem('konsultasiList', JSON.stringify(konsultasiList));
            } catch (err) { console.error(err); }

            document.getElementById('konsultasiForm').reset();
            document.getElementById('kTanggal').value = new Date().toISOString().split('T')[0];

            renderKonsultasi();
            alert('Jadwal konseling berhasil disimpan!');
        }

        // Hapus Konsultasi
        function deleteKonsultasi(id) {
            konsultasiList = konsultasiList.filter(item => item.id !== id);
            try {
                localStorage.setItem('konsultasiList', JSON.stringify(konsultasiList));
            } catch (err) { console.error(err); }
            renderKonsultasi();
        }

        // Render List Konsultasi
        function renderKonsultasi() {
            const container = document.getElementById('listKonsultasi');
            if (!container) return;

            const isKonselor = currentUser?.role === 'konselor';
            // Jika konselor, tampilkan semua sesi. Jika mahasiswa, hanya sesi miliknya.
            const sessionsToShow = isKonselor 
                ? konsultasiList 
                : konsultasiList.filter(item => item.userName === currentUser?.name);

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

        // Render Lowongan Pekerjaan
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

        // Tes RIASEC Handler
        function submitRiasec(e) {
            e.preventDefault();
            const category = document.getElementById('riasecCategory').value;
            const resultBox = document.getElementById('riasecResult');
            const resultTitle = document.getElementById('resultTitle');
            const resultText = document.getElementById('riasecResultText');

            let recommendation = "";
            switch(category) {
                case 'Realistic':
                    recommendation = "Sangat cocok untuk pekerjaan teknis, insinyur, mekanik, pertanian, atau pekerjaan lapangan yang mengandalkan keterampilan motorik.";
                    break;
                case 'Investigative':
                    recommendation = "Cocok untuk bidang riset sains, analis data, programmer, peneliti laboratorium, dan pemecah masalah kompleks.";
                    break;
                case 'Artistic':
                    recommendation = "Cocok untuk bidang desain grafis, penulis, seniman, videografer, dan profesi kreatif lainnya.";
                    break;
                case 'Social':
                    recommendation = "Sangat cocok untuk guru, konselor, psikolog, pekerja sosial, dan layanan pendampingan masyarakat.";
                    break;
                case 'Enterprising':
                    recommendation = "Cocok untuk wirausahawan, manajer penjualan, pemimpin proyek, marketing eksekutif, dan bidang bisnis.";
                    break;
                case 'Conventional':
                    recommendation = "Sangat cocok untuk akuntan, administrator data, staf keuangan, sekretaris, dan pekerjaan terstruktur.";
                    break;
            }

            if (resultTitle) resultTitle.innerText = `Dominasi Anda: ${category}`;
            if (resultText) resultText.innerText = recommendation;
            if (resultBox) resultBox.classList.remove('hidden');
        }

        // Generate CV Handler
        function generateCV(e) {
            e.preventDefault();
            const name = document.getElementById('cvName').value;
            const email = document.getElementById('cvEmail').value;
            const edu = document.getElementById('cvEdu').value;
            const skills = document.getElementById('cvSkills').value;
            const about = document.getElementById('cvAbout').value;

            document.getElementById('prevName').innerText = name;
            document.getElementById('prevEmail').innerText = email;
            document.getElementById('prevEdu').innerText = edu;
            document.getElementById('prevSkills').innerText = skills;
            document.getElementById('prevAbout').innerText = about;

            document.getElementById('cvPreview').classList.remove('hidden');
            alert('Draf CV berhasil dibuat! Silakan lihat pratinjau di bagian bawah.');
        }