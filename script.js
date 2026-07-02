(() => {
  const CONFIG = window.NOVO_COMECO_CONFIG;
  const qs = new URLSearchParams(location.search);
  const playerId = window.PLAYER_ID || qs.get('player') || qs.get('p') || 'gabriel';
  const player = CONFIG.players.find(p => p.id === playerId) || CONFIG.players[0];
  const type = player.type || 'standard';
  const isMobile = matchMedia('(max-width: 700px), (pointer: coarse)').matches;

  document.body.classList.add('type-' + (type === 'standard' ? 'standard' : type));
  if (isMobile) document.body.classList.add('mobile');

  const $ = s => document.querySelector(s);
  const startPanel = $('#startPanel');
  const dialoguePanel = $('#dialoguePanel');
  const textbox = $('#textbox');
  const answerArea = $('#answerForm');
  const answerInput = $('#answerInput');
  const status = $('#status');
  const finalScreen = $('#finalScreen');
  const finalImage = $('#finalImage');
  const finalCaption = $('#finalCaption');
  const whiteout = $('#whiteout');
  const glitchLayer = $('#glitchLayer');
  const flashWord = $('#flashWord');
  const bgVideo = $('#bgVideo');
  const startTitle = $('#startTitle');
  const startSubtitle = $('#startSubtitle');
  const lockedPanel = $('#lockedPanel');
  const usedPanel = $('#usedPanel');
  const accessForm = $('#accessForm');
  const accessInput = $('#accessInput');
  const startButton = $('#startButton');

  const sounds = {
    confirm: new Audio('assets/audio/confirm.wav'),
    glitch: new Audio('assets/audio/glitch.wav'),
    transition: new Audio('assets/audio/transition.mp3'),
    musicMain: new Audio(type === 'devil' ? 'assets/audio/music-final.mp3' : 'assets/audio/music-main.mp3'),
    musicFinal: new Audio('assets/audio/music-final.mp3')
  };

  Object.values(sounds).forEach(a => { a.preload = 'auto'; a.volume = .50; });
  sounds.confirm.volume = .22;
  sounds.glitch.volume = type === 'devil' ? .36 : .26;
  sounds.transition.volume = .40;
  sounds.musicMain.volume = type === 'devil' ? .24 : .20;
  sounds.musicFinal.volume = .12;
  sounds.musicMain.loop = true;
  sounds.musicFinal.loop = true;

  let audioCtx = null;
  let activeBeeps = [];
  let typingFinished = false;
  const usedKey = `novoComeco:used:${player.id}`;
  const localAnswerKey = 'novoComeco:answers';
  let ambientTimer = null;
  let endingStarted = false;

  function normalize(str){
    return (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g,'')
      .replace(/[^a-z0-9\s]/g,' ')
      .replace(/\s+/g,' ')
      .trim();
  }

  function classifyAnswer(text){
    const n = normalize(text);
    const scores = {peace:0, destruction:0, freedom:0};
    for (const [key, rule] of Object.entries(CONFIG.contextRules)){
      for (const w of rule.words){
        const nw = normalize(w);
        const reg = new RegExp(`(^|\\s)${nw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s|$)`, 'i');
        if (reg.test(n)) scores[key] += 2;
      }
      for (const phrase of rule.phrases){
        if (n.includes(normalize(phrase))) scores[key] += 4;
      }
    }
    const ranked = Object.entries(scores).sort((a,b)=>b[1]-a[1]);
    return ranked[0][1] > 0 ? ranked[0][0] : 'default';
  }

  function setFinalImage(){
    if (type === 'missing') finalImage.src = 'assets/images/final-missing.png';
    else if (type === 'devil') finalImage.src = 'assets/images/final-devil.svg';
    else finalImage.src = 'assets/images/final-default.png';

    if (finalCaption) finalCaption.textContent = '';
  }

  function makeLine(segments = [], opts = {}){
    return {
      segments,
      pauseAfter: opts.pauseAfter ?? 480,
      speed: opts.speed ?? null,
      spaced: !!opts.spaced,
      glitch: !!opts.glitch,
      event: opts.event || null,
      clearBefore: !!opts.clearBefore
    };
  }

  function seg(text, cls=''){ return {text, cls}; }

  function characterLines(){
    const lines = [];
    for (const c of player.characters){
      const label = c.glitched ? glitchName(c.name) : c.name;
      const cls = c.red ? 'red' : c.unknown ? 'unknown' : c.glitched ? 'dim bugged' : '';
      lines.push(makeLine([seg(label, cls)], {pauseAfter: 520, glitch: !!c.glitched || !!c.unknown}));
    }
    return lines;
  }

  function glitchName(name){
    if (!name) return '████';
    if (name.toLowerCase().includes('patrick')) return 'P█tr▒ck';
    return name[0] + '█'.repeat(Math.max(2, name.length-2)) + name[name.length-1];
  }

  function introSequence(){
    const names = characterLines();
    if (type === 'missing'){
      return [
        makeLine([seg('...')], {pauseAfter: 780, speed: 78}),
        makeLine([seg('O Lugar tenta reconhecer sua existência.')], {pauseAfter: 820, speed: 58, glitch:true}),
        makeLine([seg('Interessante...')], {pauseAfter: 780, speed: 72}),
        ...names,
        makeLine([seg('todos fragmentos de uma mesma existência,')], {pauseAfter: 500, spaced:true}),
        makeLine([seg('uma resposta é requerida,')], {pauseAfter: 650}),
        makeLine([seg('qual sua ordem para o novo mundo?')], {pauseAfter: 720, speed: 88, event:'question'})
      ];
    }

    if (type === 'devil'){
      return [
        ...names,
        makeLine([seg('todos fragmentos de uma mesma existência.')], {pauseAfter: 680, spaced:true}),
        makeLine([seg('O luga', 'italic'), seg('--')], {pauseAfter: 420, speed: 90, glitch:true}),
        makeLine([seg('Não.', 'red')], {pauseAfter: 860, speed: 116, glitch:true, event:'devilNo'}),
        makeLine([seg('o lugar', 'italic'), seg(' reconhece sua existência,')], {pauseAfter: 620}),
        makeLine([seg('uma resposta é requerida,')], {pauseAfter: 650}),
        makeLine([seg('qual sua ordem para o novo mundo?')], {pauseAfter: 720, speed: 88, event:'question'})
      ];
    }

    return [
      ...names,
      makeLine([seg('todos fragmentos de uma mesma existência,')], {pauseAfter: 500, spaced:true}),
      makeLine([seg('o '), seg('lugar','italic'), seg(' reconhece sua existência,')], {pauseAfter: 620}),
      makeLine([seg('uma resposta é requerida,')], {pauseAfter: 650}),
      makeLine([seg('qual sua ordem para o novo mundo?')], {pauseAfter: 720, speed: 88, event:'question'})
    ];
  }

  function responseSequence(answer){
    if (type === 'devil'){
      return CONFIG.responses.devil.map((t,i)=>makeLine([seg(t, 'red')], {
        pauseAfter: i === 0 ? 900 : 700,
        speed: i === 0 ? 70 : null,
        glitch: i === 0
      }));
    }
    const category = classifyAnswer(answer);
    return CONFIG.responses[category].map((t,i)=>makeLine([seg(t)], {
      pauseAfter: i === 0 ? 950 : 720,
      event: type === 'standard' && i === 0 && category === 'peace' ? 'bored' : null
    }));
  }

  function canAccessDevil(){
    if (type !== 'devil') return true;
    const key = qs.get('chave') || sessionStorage.getItem('novoComeco:devilKey');
    return key === player.accessKey;
  }

  function showLocked(){
    startPanel.classList.add('hidden');
    dialoguePanel.classList.add('hidden');
    lockedPanel.classList.remove('hidden');
  }

  function showUsed(){
    startPanel.classList.add('hidden');
    dialoguePanel.classList.add('hidden');
    usedPanel.classList.remove('hidden');
  }

  function prepareStart(){
    setFinalImage();
    startTitle.textContent = 'Você ouve um chamado.';
    startSubtitle.textContent = 'Você o atende?';
    if (startButton) startButton.textContent = 'sim';
    if (!canAccessDevil()) return showLocked();
    if (localStorage.getItem(usedKey) === 'true') return showUsed();
  }

  accessForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (accessInput.value.trim() === player.accessKey){
      sessionStorage.setItem('novoComeco:devilKey', player.accessKey);
      lockedPanel.classList.add('hidden');
      startPanel.classList.remove('hidden');
    } else {
      accessInput.value = '';
      accessInput.placeholder = 'chave incorreta';
      hitGlitch();
    }
  });

  function unlockAudio(){
    if (!audioCtx){
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(()=>{});
  }

  function playMusicStart(){
    if (type === 'missing') return;
    sounds.musicMain.currentTime = 0;
    sounds.musicMain.play().catch(()=>{});
  }

  function playTypeBeep(ch){
    if (!audioCtx || !ch.trim() || typingFinished) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();

    const devil = type === 'devil';
    const missing = type === 'missing';
    const base = devil ? 170 : missing ? 410 : 620;
    const variation = devil ? Math.random() * 65 : Math.random() * 45;
    const duration = devil ? 0.045 : 0.034;
    const volume = devil ? 0.038 : missing ? 0.026 : 0.034;

    osc.type = devil ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(base + variation, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(devil ? 900 : 1500, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.012);
    activeBeeps.push({osc, gain});
    osc.onended = () => { activeBeeps = activeBeeps.filter(b => b.osc !== osc); };
  }

  function stopTypingSound(){
    typingFinished = true;
    const now = audioCtx ? audioCtx.currentTime : 0;
    for (const b of activeBeeps){
      try{
        b.gain.gain.cancelScheduledValues(now);
        b.gain.gain.setValueAtTime(0.0001, now);
        b.osc.stop(now + 0.01);
      }catch(_){}
    }
    activeBeeps = [];
  }

  function playOne(a){
    if (!a) return;
    try{
      a.pause();
      a.currentTime = 0;
      a.play().catch(()=>{});
    }catch(_){}
  }

  async function typeLines(lines, options = {}){
    typingFinished = false;
    textbox.classList.add('cursor');
    document.body.classList.add('reading');

    for (const line of lines){
      if (line.clearBefore) textbox.textContent = '';
      const lineEl = document.createElement('span');
      lineEl.className = 'text-line' + (line.spaced ? ' spaced' : '');
      textbox.appendChild(lineEl);

      if (line.glitch) hitGlitch(.18);
      if (line.event) runLineEvent(line.event);

      for (const s of line.segments){
        const span = document.createElement('span');
        if (s.cls) span.className = s.cls;
        lineEl.appendChild(span);

        for (const ch of s.text){
          span.textContent += ch;
          playTypeBeep(ch);
          await sleep(line.speed || (isMobile ? 38 : 44));
        }
      }
      await sleep(line.pauseAfter || 450);
    }

    stopTypingSound();
    if (options.removeCursor) textbox.classList.remove('cursor');
    document.body.classList.remove('reading');
  }

  function runLineEvent(eventName){
    if (eventName === 'question'){
      document.body.classList.add('question-pulse');
      setTimeout(()=>document.body.classList.remove('question-pulse'), 900);
    }
    if (eventName === 'devilNo'){
      setTimeout(()=>flash('me escolha'), 360);
    }
    if (eventName === 'bored'){
      document.body.classList.add('bored-world');
      setTimeout(()=>document.body.classList.remove('bored-world'), 1200);
    }
  }


  function startAmbientEffects(){
    if (ambientTimer) clearInterval(ambientTimer);
    ambientTimer = setInterval(() => {
      if (endingStarted || finalScreen.classList.contains('active')) return;
      if (type === 'devil'){
        if (Math.random() < .42) hitGlitch(.55);
        if (Math.random() < .18) flash(Math.random() < .5 ? 'me escolha' : 'não');
      } else if (type === 'missing'){
        if (Math.random() < .28) realitySlip(520);
      } else {
        if (Math.random() < .18) realitySlip(430);
      }
    }, type === 'devil' ? 7200 : 9800);
  }

  function realitySlip(ms=480){
    document.body.classList.add('reality-slip');
    setTimeout(()=>document.body.classList.remove('reality-slip'), ms);
  }

  function sleep(ms){ return new Promise(r => setTimeout(r, ms)); }

  async function startExperience(){
    unlockAudio();
    startPanel.classList.add('hidden');
    dialoguePanel.classList.remove('hidden');
    document.body.classList.add('started');
    playMusicStart();
    startAmbientEffects();
    bgVideo.play().catch(()=>{});
    await typeLines(introSequence());
    if (type === 'devil') setTimeout(()=>flash('Me escolha'), 220);
    textbox.classList.remove('cursor');
    answerArea.classList.remove('hidden');
    answerInput.disabled = false;
    answerInput.readOnly = false;
    answerInput.removeAttribute('disabled');
    answerInput.removeAttribute('readonly');
    answerInput.style.pointerEvents = 'auto';
    setTimeout(()=>answerInput.focus({preventScroll:true}), 120);
  }

  function flash(text){
    flashWord.textContent = text;
    flashWord.classList.remove('show');
    void flashWord.offsetWidth;
    flashWord.classList.add('show');
    if (type !== 'missing') playOne(sounds.glitch);
  }

  function hitGlitch(amount=.55){
    glitchLayer.classList.remove('hit');
    void glitchLayer.offsetWidth;
    glitchLayer.classList.add('hit');
    if (type !== 'missing' && Math.random() < amount) playOne(sounds.glitch);
    document.body.classList.add('shake');
    setTimeout(()=>document.body.classList.remove('shake'), 300);
  }

  function fadeAudio(audio, to=0, duration=2500){
    if (!audio) return;
    const from = audio.volume;
    const start = performance.now();
    function tick(now){
      const p = Math.min(1, (now-start)/duration);
      audio.volume = from + (to-from)*p;
      if (p < 1) requestAnimationFrame(tick);
      else if (to === 0) { audio.pause(); audio.currentTime = 0; audio.volume = from; }
    }
    requestAnimationFrame(tick);
  }

  function saveLocal(answer, category){
    const all = JSON.parse(localStorage.getItem(localAnswerKey) || '[]');
    all.push({
      player: player.name,
      playerId: player.id,
      type,
      characters: player.characters.map(c=>c.name),
      answer,
      category,
      at: new Date().toISOString()
    });
    localStorage.setItem(localAnswerKey, JSON.stringify(all));
  }

  function submitRemote(answer, category){
    if (!CONFIG.formEndpoint || !CONFIG.formEndpoint.trim()) return;
    const iframeName = 'hiddenSubmitFrame';
    let iframe = document.querySelector(`iframe[name="${iframeName}"]`);
    if (!iframe){
      iframe = document.createElement('iframe');
      iframe.name = iframeName;
      iframe.style.display = 'none';
      document.body.appendChild(iframe);
    }
    const form = document.createElement('form');
    form.action = CONFIG.formEndpoint.trim();
    form.method = 'POST';
    form.target = iframeName;
    const data = {
      _subject: 'Resposta - Novo Começo RPG',
      _captcha: 'false',
      player: player.name,
      player_id: player.id,
      tipo: type,
      personagens: player.characters.map(c=>c.name).join(', '),
      categoria_detectada: category,
      resposta: answer,
      horario: new Date().toISOString()
    };
    for (const [name, value] of Object.entries(data)){
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = value;
      form.appendChild(input);
    }
    document.body.appendChild(form);
    form.submit();
    setTimeout(()=>form.remove(), 1500);
  }

  async function handleSubmit(e){
    e.preventDefault();
    const answer = answerInput.value.trim();
    if (!answer){
      status.textContent = 'Uma resposta é requerida.';
      answerInput.focus();
      return;
    }

    const category = type === 'devil' ? 'devil' : classifyAnswer(answer);
    localStorage.setItem(usedKey, 'true');
    saveLocal(answer, category);
    submitRemote(answer, category);
    playOne(sounds.confirm);

    answerInput.disabled = true;
    answerArea.classList.add('hidden');
    document.body.classList.remove('question-pulse');
    textbox.textContent = '';
    textbox.classList.add('cursor');

    await sleep(2800);
    await typeLines([
      makeLine([seg('...')], {pauseAfter: 520, speed: 90}),
      makeLine([seg('......')], {pauseAfter: 560, speed: 80})
    ]);

    textbox.textContent = '';
    if (type === 'devil'){
      hitGlitch(.9);
    }

    await typeLines(responseSequence(answer));
    await sleep(1050);
    endSequence();
  }

  function endSequence(){
    endingStarted = true;
    if (ambientTimer) clearInterval(ambientTimer);
    stopTypingSound();
    document.body.classList.add('ending');
    if (type !== 'missing') fadeAudio(sounds.musicMain, 0, 4200);
    if (type === 'standard') {
      sounds.musicFinal.currentTime = 0;
      sounds.musicFinal.play().catch(()=>{});
      fadeAudio(sounds.musicFinal, .07, 4300);
    }
    if (type !== 'missing') playOne(sounds.transition);
    whiteout.classList.add('active');
    setTimeout(()=>{ hitGlitch(1); }, type === 'devil' ? 3000 : 3800);
    setTimeout(()=>{
      finalScreen.classList.add('active');
      if (type !== 'missing') playOne(sounds.glitch);
    }, 5400);
  }

  $('#answerForm').addEventListener('submit', handleSubmit);
  startButton.addEventListener('click', startExperience);
  $('#resetLocal').addEventListener('click', () => { localStorage.removeItem(usedKey); location.reload(); });
  prepareStart();
})();
