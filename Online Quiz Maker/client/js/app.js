import { api } from './api.js';

const appEl = document.getElementById('app');
const navEl = document.getElementById('nav');

const state = {
  user: null,
  quizzes: [],
  currentQuiz: null,
  attemptResult: null,
};

// Simple client-side router
const routes = {};
function route(path, component) { routes[path] = component; }
function navigate(path) {
  window.history.pushState({}, '', path);
  render();
}
window.addEventListener('popstate', render);

function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
function setContent(el, html) { el.innerHTML = html; }

function renderNav() {
  const links = [];
  links.push(`<a href="/" data-link>Home</a>`);
  links.push(`<a href="/quizzes" data-link>Browse Quizzes</a>`);
  if (state.user) {
    links.push(`<a href="/create" data-link>Create Quiz</a>`);
    links.push(`<span>Hi, <b>${state.user.username}</b></span>`);
    links.push(`<a href="#" class="btn" id="logoutBtn">Logout</a>`);
  } else {
    links.push(`<a href="/login" class="btn" data-link>Login</a>`);
    links.push(`<a href="/register" data-link>Register</a>`);
  }
  navEl.innerHTML = links.join('');
  navEl.querySelectorAll('[data-link]').forEach(a => a.addEventListener('click', (e)=>{ e.preventDefault(); navigate(a.getAttribute('href')); }));
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) logoutBtn.onclick = async (e)=>{ e.preventDefault(); await api.logout(); state.user = null; navigate('/'); };
}

async function ensureUser() {
  try { state.user = await api.me(); } catch { state.user = null; }
}

// Pages
route('/', async () => {
  return `
    <section class="hero card">
      <h1>Create and Take Quizzes</h1>
      <p>Build quizzes with multiple-choice questions, then share and take them anywhere.</p>
      <div class="cta">
        <a class="button" data-link href="/quizzes">Take a Quiz</a>
        ${state.user ? '<a class="button secondary" data-link href="/create">Create a Quiz</a>' : '<a class="button secondary" data-link href="/login">Login to Create</a>'}
      </div>
    </section>
    <section class="grid cols-2">
      <div class="card">
        <h3>Build in Minutes</h3>
        <p class="muted">Add questions and answers quickly with our simple creator.</p>
      </div>
      <div class="card">
        <h3>Responsive Design</h3>
        <p class="muted">Works beautifully on mobile and desktop.</p>
      </div>
    </section>
  `;
});

route('/login', async () => authForm('Login', async (f)=>{ await api.login(f.username, f.password); await ensureUser(); navigate('/'); }));
route('/register', async () => authForm('Register', async (f)=>{ await api.register(f.username, f.password); navigate('/login'); }));

function authForm(title, onSubmit) {
  setTimeout(()=>{
    const form = document.querySelector('#authForm');
    form.onsubmit = async (e)=>{
      e.preventDefault();
      const fd = new FormData(form);
      const data = Object.fromEntries(fd.entries());
      try { await onSubmit(data); } catch (e) { alert(e.message); }
    };
  });
  return `
    <div class="card" style="max-width:480px;margin:24px auto;">
      <h2>${title}</h2>
      <form id="authForm" class="grid">
        <div class="field"><div class="label">Username</div><input class="input" name="username" required /></div>
        <div class="field"><div class="label">Password</div><input class="input" type="password" name="password" required /></div>
        <button class="button">${title}</button>
      </form>
    </div>
  `;
}

route('/quizzes', async () => {
  state.quizzes = await api.listQuizzes();
  const items = state.quizzes.map(q=>`
    <div class="item">
      <div>
        <div style="font-weight:700">${q.title}</div>
        <div class="muted">by ${q.owner_username || 'anonymous'} · ${new Date(q.created_at).toLocaleString()}</div>
      </div>
      <a class="button" data-link href="/quiz/${q.id}">Take</a>
    </div>
  `).join('');
  return `<div class="card"><h2>Available Quizzes</h2><div class="list">${items || '<p>No quizzes yet.</p>'}</div></div>`;
});

route('/create', async () => {
  if (!state.user) { navigate('/login'); return ''; }
  setTimeout(setupCreatePage);
  return `
    <div class="card">
      <h2>Create Quiz</h2>
      <form id="createForm">
        <div class="field"><div class="label">Title</div><input class="input" name="title" required /></div>
        <div class="field"><div class="label">Description</div><textarea name="description" rows="3"></textarea></div>
        <div id="questions"></div>
        <div class="actions"><button type="button" id="addQuestion" class="button secondary">Add Question</button></div>
        <div class="actions"><button class="button">Save Quiz</button></div>
      </form>
    </div>
  `;
});

function setupCreatePage(){
  const questionsEl = document.getElementById('questions');
  const addQBtn = document.getElementById('addQuestion');
  const form = document.getElementById('createForm');

  function addQuestion() {
    const idx = questionsEl.children.length + 1;
    const qEl = h(`
      <div class="quiz-shell" style="margin:16px 0">
        <div class="field"><div class="label">Question ${idx}</div><input class="input" name="qtext" placeholder="Type your question..." required /></div>
        <div class="options"></div>
        <div class="actions"><button type="button" class="button secondary addOpt">Add Option</button></div>
      </div>
    `);
    questionsEl.appendChild(qEl);
    const opts = qEl.querySelector('.options');
    function addOption(){
      const optIdx = opts.children.length;
      const letters = ['A','B','C','D','E','F'];
      const o = h(`
        <label class="option" style="cursor:auto">
          <span class="pill">${letters[optIdx] || '?'}</span>
          <input type="text" class="input" name="otext" placeholder="Option text" required />
          <label style="margin-left:auto;display:flex;align-items:center;gap:6px"><input type="checkbox" name="ocorrect" /> Correct</label>
        </label>
      `);
      opts.appendChild(o);
    }
    addOption(); addOption(); // two by default
    qEl.querySelector('.addOpt').onclick = addOption;
  }
  addQBtn.onclick = addQuestion; addQuestion();

  form.onsubmit = async (e)=>{
    e.preventDefault();
    try {
      const title = form.querySelector('input[name="title"]').value.trim();
      const description = form.querySelector('textarea[name="description"]').value.trim();
      const qEls = Array.from(questionsEl.children);
      const questions = qEls.map((qEl)=>{
        const text = qEl.querySelector('input[name="qtext"]').value.trim();
        const optRows = Array.from(qEl.querySelectorAll('.options > label.option'));
        const options = optRows.map(r=>({
          text: r.querySelector('input[name="otext"]').value.trim(),
          is_correct: r.querySelector('input[name="ocorrect"]').checked,
        }));
        return { text, options };
      });
      await api.createQuiz({ title, description, questions });
      alert('Quiz created!');
      navigate('/quizzes');
    } catch (err) { alert(err.message); }
  };
}

route('/quiz/:id', async (params) => {
  const id = params.id;
  const quiz = await api.getQuiz(id);
  state.currentQuiz = quiz;
  const first = quiz.questions[0];
  setTimeout(()=>setupTakePage(quiz));
  return `
    <div class="quiz-shell">
      <div class="question-meta">Question 1/${quiz.questions.length}</div>
      <div class="question-text">${first.text}</div>
      <div class="options" id="opts"></div>
      <div class="actions"><button class="button" id="nextBtn">Next</button></div>
    </div>
  `;
});

function setupTakePage(quiz){
  let idx = 0; const answers = [];
  const meta = document.querySelector('.question-meta');
  const qtext = document.querySelector('.question-text');
  const optsEl = document.getElementById('opts');
  const nextBtn = document.getElementById('nextBtn');

  function renderQuestion(){
    const q = quiz.questions[idx];
    meta.textContent = `Question ${idx+1}/${quiz.questions.length}`;
    qtext.textContent = q.text;
    optsEl.innerHTML='';
    let selected = null;
    q.options.forEach((o, i)=>{
      const letters = ['A','B','C','D','E','F'];
      const el = h(`<div class="option"><span class="pill">${letters[i]}</span><div>${o.text}</div></div>`);
      el.onclick = ()=>{
        selected = o.id; optsEl.querySelectorAll('.option').forEach(x=>x.classList.remove('selected')); el.classList.add('selected');
      };
      optsEl.appendChild(el);
    });
    nextBtn.textContent = idx === quiz.questions.length-1 ? 'Submit' : 'Next';
    nextBtn.onclick = async ()=>{
      answers[idx] = { question_id: quiz.questions[idx].id, selected_option_id: selected };
      if (idx < quiz.questions.length-1) { idx++; renderQuestion(); } else {
        try {
          const result = await api.submit(quiz.id, answers);
          state.attemptResult = result;
          navigate(`/results/${quiz.id}`);
        } catch(e){ alert(e.message); }
      }
    };
  }
  renderQuestion();
}

route('/results/:id', async () => {
  const r = state.attemptResult;
  if (!r) { navigate('/'); return ''; }
  const score = `${r.score}/${r.total}`;
  const questionsHtml = r.questions.map((q, qi)=>{
    const opts = q.options.map((o, oi)=>{
      const letters = ['A','B','C','D','E','F'];
      const classes = ['option'];
      if (o.is_correct === 1) classes.push('correct');
      return `<div class="${classes.join(' ')}"><span class="pill">${letters[oi]}</span><div>${o.text}</div></div>`;
    }).join('');
    return `<div class="quiz-shell" style="margin:14px 0"><div class="question-meta">Question ${qi+1}</div><div class="question-text">${q.text}</div><div class="options">${opts}</div></div>`;
  }).join('');
  return `<div class="card"><h2>Your Score: ${score}</h2><p>Review the correct answers below.</p>${questionsHtml}<div class="actions"><a class="button" data-link href="/quizzes">Back to Quizzes</a></div></div>`;
});

// Render engine
async function render() {
  renderNav();
  const path = window.location.pathname;
  const match = Object.keys(routes).find(p=>{
    if (!p.includes(':')) return p === path;
    const rx = new RegExp('^'+p.replace(/:[^/]+/g, '([^/]+)')+'$');
    return rx.test(path);
  });
  let comp = routes[match || '/'];
  let params = {};
  if (match && match.includes(':')){
    const keys = (match.match(/:([^/]+)/g)||[]).map(s=>s.slice(1));
    const rx = new RegExp('^'+match.replace(/:[^/]+/g, '([^/]+)')+'$');
    const vals = path.match(rx).slice(1);
    params = Object.fromEntries(keys.map((k,i)=>[k, vals[i]]));
  }
  try {
    const html = await comp(params);
    setContent(appEl, html);
    // activate internal links
    appEl.querySelectorAll('[data-link]').forEach(a=>a.addEventListener('click', (e)=>{ e.preventDefault(); navigate(a.getAttribute('href')); }));
  } catch (e) {
    setContent(appEl, `<div class="card"><h3>Error</h3><p>${e.message}</p></div>`);
  }
}

// bootstrap
(async function init(){
  await ensureUser();
  render();
})();
