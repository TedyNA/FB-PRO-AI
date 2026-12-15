export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Endpoint API untuk generate status menggunakan Gemini AI
    if (request.method === 'POST' && url.pathname === '/api/generate') {
      try {
        const { topic } = await request.json();
        const cleanTopic = (topic || 'kehidupan sehari-hari dan motivasi').trim();

        if (!env.GEMINI_API_KEY) {
          return new Response(
            JSON.stringify({ error: 'GEMINI_API_KEY belum diatur di Settings > Variables & Secrets Cloudflare.' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
          );
        }

        const prompt = `Kamu adalah kreator konten Facebook Pro (FB Pro) sukses di Indonesia.
Buatkan 4 ide status teks harian untuk akun FB Pro baru yang sedang mengejar syarat monetisasi berdasarkan topik: "${cleanTopic}".

Aturan ketat:
1. Gaya bahasa santai, akrab, natural seperti status orang Indonesia asli (bukan bahasa robot/terjemahan kaku).
2. Wajib memancing interaksi organik (komentar/diskusi) tanpa memakai kata-kata spam yang melanggar kebijakan monetisasi Meta (hindari kata "komen di bawah", "like dan share", "follow balik", atau "bagi-bagi duit").
3. Buat 4 kategori berbeda:
   - Diskusi / Pertanyaan Ringan (cocok pakai background warna FB)
   - Opini / Sudut Pandang Unik
   - Tips Singkat / Edukasi Praktis
   - Hook Caption untuk Reels / Video Pendek
4. Kembalikan HANYA dalam format JSON array murni tanpa markdown atau teks tambahan:
[{"category": "Nama Kategori", "text": "Isi status siap copy"}]`;

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${env.GEMINI_API_KEY}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.85,
                responseMimeType: 'application/json',
              },
            }),
          }
        );

        const data = await geminiRes.json();

        if (!geminiRes.ok) {
          return new Response(
            JSON.stringify({ error: data.error?.message || 'Gagal memanggil Gemini API' }),
            { status: 500, headers: { 'Content-Type': 'application/json' } }
          );
        }

        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
        const parsedTemplates = JSON.parse(rawText);

        return new Response(JSON.stringify({ templates: parsedTemplates }), {
          headers: { 'Content-Type': 'application/json' },
        });
      } catch (err) {
        return new Response(
          JSON.stringify({ error: 'Terjadi kesalahan saat memproses AI: ' + err.message }),
          { status: 500, headers: { 'Content-Type': 'application/json' } }
        );
      }
    }

    // Halaman Utama UI Mobile-First
    const html = `<!DOCTYPE html>
<html lang="id" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>FB Pro AI Daily Assistant</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          colors: {
            zinc: { 950: '#09090b', 900: '#18181b', 800: '#27272a' }
          }
        }
      }
    }
  </script>
</head>
<body class="bg-zinc-950 text-zinc-100 min-h-screen antialiased selection:bg-blue-500 selection:text-white">
  <main class="max-w-md mx-auto p-4 space-y-6 pb-12">
    <!-- Header -->
    <header class="border-b border-zinc-800 pb-3 flex justify-between items-center">
      <div>
        <div class="flex items-center gap-2">
          <h1 class="text-xl font-bold text-blue-400">FB Pro Assistant</h1>
          <span class="text-[10px] font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded-full">AI Powered</span>
        </div>
        <p class="text-xs text-zinc-400 mt-0.5">Generator Status Harian & Checklist Monetisasi</p>
      </div>
      <span id="dateBadge" class="text-[11px] bg-zinc-900 border border-zinc-800 px-2.5 py-1 rounded-full text-zinc-400"></span>
    </header>

    <!-- Checklist Harian -->
    <section class="bg-zinc-900 p-4 rounded-xl border border-zinc-800 space-y-3">
      <div class="flex justify-between items-center">
        <h2 class="text-sm font-semibold text-zinc-200">
          Target Harian (<span id="taskCount">0</span>/4)
        </h2>
        <button onclick="resetTasks()" class="text-[11px] text-zinc-500 hover:text-zinc-300">Reset</button>
      </div>
      <div id="checklistContainer" class="space-y-2.5"></div>
    </section>

    <!-- Generator Topik AI -->
    <section class="space-y-2.5">
      <label class="text-xs font-medium text-zinc-400">Topik / Niche Status Hari Ini:</label>
      <div class="flex gap-2">
        <input
          type="text"
          id="topicInput"
          placeholder="Misal: rekomendasi film, tips kerja, kopi..."
          class="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm text-zinc-100 focus:outline-none focus:border-blue-500"
          onkeypress="if(event.key === 'Enter') generateWithAI()"
        />
        <button
          id="generateBtn"
          onclick="generateWithAI()"
          class="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 active:scale-95 transition px-4 py-2.5 rounded-lg text-sm font-medium text-white shrink-0"
        >
          Generate AI
        </button>
      </div>

      <!-- Quick Niche Pills -->
      <div class="flex flex-wrap gap-1.5 pt-0.5">
        <button onclick="quickTopic('Rekomendasi Film & Series Seru')" class="text-[11px] bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-2.5 py-1 rounded-full text-zinc-300">🎬 Film</button>
        <button onclick="quickTopic('Side Hustle & Cari Uang Online')" class="text-[11px] bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-2.5 py-1 rounded-full text-zinc-300">💸 Cuan</button>
        <button onclick="quickTopic('Motivasi & Realita Hidup')" class="text-[11px] bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-2.5 py-1 rounded-full text-zinc-300">🔥 Motivasi</button>
        <button onclick="quickTopic('Fakta Unik & Misteri Dunia')" class="text-[11px] bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-2.5 py-1 rounded-full text-zinc-300">💡 Fakta Unik</button>
        <button onclick="quickTopic('Berita Viral & Tren Hari Ini')" class="text-[11px] bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-2.5 py-1 rounded-full text-zinc-300">⚡ Tren</button>
      </div>
    </section>

    <!-- Error Alert -->
    <div id="errorBox" class="hidden bg-red-950/60 border border-red-800 text-red-200 text-xs p-3 rounded-xl"></div>

    <!-- Hasil Status Siap Copy -->
    <section class="space-y-3" id="cardsContainer"></section>
  </main>

  <script>
    const DAILY_TASKS = [
      'Upload 2 Status Teks Interaktif (Pagi & Malam)',
      'Upload 1-2 Reels Original / Remix Valid',
      'Balas semua komentar dalam 1 jam pertama',
      'Interaksi organik di 5-10 kreator satu niche'
    ];

    const DEFAULT_TEMPLATES = [
      {
        category: 'Diskusi / Pertanyaan Ringan',
        text: 'Kalau dikasih waktu luang seharian penuh tanpa gangguan kerjaan atau HP, hal pertama yang paling pengen kalian lakuin apa?'
      },
      {
        category: 'Opini / Sudut Pandang Unik',
        text: 'Kadang yang bikin kita capek bukan kerjaannya, tapi ekspektasi pengen hasil serba instan. Pelan-pelan asal tiap hari jalan jauh lebih masuk akal.'
      },
      {
        category: 'Tips Singkat / Edukasi Praktis',
        text: 'Buat yang baru mulai bangun akun dari nol: jangan terlalu pusing mikirin alat mahal. Fokus dulu bikin orang betah baca atau nonton sampai habis.'
      }
    ];

    let currentTemplates = [...DEFAULT_TEMPLATES];
    const todayKey = 'fbpro_tasks_' + new Date().toISOString().slice(0, 10);
    let completedTasks = JSON.parse(localStorage.getItem(todayKey) || '[]');

    document.getElementById('dateBadge').textContent = new Date().toLocaleDateString('id-ID', {
      day: 'numeric', month: 'short'
    });

    function renderChecklist() {
      const container = document.getElementById('checklistContainer');
      document.getElementById('taskCount').textContent = completedTasks.length;
      container.innerHTML = DAILY_TASKS.map((task, i) => {
        const checked = completedTasks.includes(task);
        return \`
          <label class="flex items-start gap-2.5 text-sm text-zinc-300 cursor-pointer select-none">
            <input type="checkbox" \${checked ? 'checked' : ''} onchange="toggleTask(\${i})"
              class="mt-0.5 rounded accent-blue-500 w-4 h-4 shrink-0" />
            <span class="\${checked ? 'line-through text-zinc-500' : ''}">\${task}</span>
          </label>
        \`;
      }).join('');
    }

    function toggleTask(index) {
      const task = DAILY_TASKS[index];
      if (completedTasks.includes(task)) {
        completedTasks = completedTasks.filter(t => t !== task);
      } else {
        completedTasks.push(task);
      }
      localStorage.setItem(todayKey, JSON.stringify(completedTasks));
      renderChecklist();
    }

    function resetTasks() {
      completedTasks = [];
      localStorage.removeItem(todayKey);
      renderChecklist();
    }

    function quickTopic(topic) {
      document.getElementById('topicInput').value = topic;
      generateWithAI();
    }

    async function generateWithAI() {
      const topic = document.getElementById('topicInput').value.trim();
      const btn = document.getElementById('generateBtn');
      const errorBox = document.getElementById('errorBox');
      const container = document.getElementById('cardsContainer');

      errorBox.classList.add('hidden');
      btn.disabled = true;
      btn.textContent = 'Meracik...';

      // Loading skeleton
      container.innerHTML = [1, 2, 3].map(() => \`
        <div class="bg-zinc-900 p-4 rounded-xl border border-zinc-800 space-y-2.5 animate-pulse">
          <div class="h-3 w-28 bg-zinc-800 rounded"></div>
          <div class="h-4 w-full bg-zinc-800 rounded"></div>
          <div class="h-4 w-3/4 bg-zinc-800 rounded"></div>
        </div>
      \`).join('');

      try {
        const res = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic })
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Gagal memuat ide status');

        currentTemplates = data.templates;
        renderCards();
      } catch (err) {
        errorBox.textContent = err.message;
        errorBox.classList.remove('hidden');
        renderCards();
      } finally {
        btn.disabled = false;
        btn.textContent = 'Generate AI';
      }
    }

    function renderCards() {
      const container = document.getElementById('cardsContainer');
      container.innerHTML = currentTemplates.map((item, idx) => \`
        <div class="bg-zinc-900 p-4 rounded-xl border border-zinc-800 space-y-2.5">
          <div class="flex justify-between items-center">
            <span class="text-xs font-medium text-blue-400">\${item.category}</span>
            <button id="btn-\${idx}" onclick="copyText(\${idx})"
              class="text-xs bg-zinc-800 hover:bg-zinc-700 active:scale-95 transition px-3 py-1 rounded-md text-zinc-200 font-medium">
              Copy Teks
            </button>
          </div>
          <p class="text-sm text-zinc-200 whitespace-pre-line leading-relaxed">\${item.text}</p>
        </div>
      \`).join('');
    }

    async function copyText(idx) {
      const text = currentTemplates[idx].text;
      await navigator.clipboard.writeText(text);
      const btn = document.getElementById('btn-' + idx);
      btn.textContent = 'Tersalin!';
      btn.classList.replace('bg-zinc-800', 'bg-emerald-600');
      setTimeout(() => {
        btn.textContent = 'Copy Teks';
        btn.classList.replace('bg-emerald-600', 'bg-zinc-800');
      }, 1800);
    }

    renderChecklist();
    renderCards();
  </script>
</body>
</html>`;

    return new Response(html, {
      headers: {
        'content-type': 'text/html;charset=UTF-8',
      },
    });
  },
};
