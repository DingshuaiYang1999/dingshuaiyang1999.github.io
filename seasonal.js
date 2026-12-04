(() => {
  const decorations=document.querySelectorAll('[data-seasonal-decoration]'),hat=document.querySelector('.avatar-hat');
  const gift=document.getElementById('gift'),overlay=document.getElementById('greeting-overlay'),flight=document.getElementById('sleigh-flight'),frame=document.getElementById('sleigh-frame');
  const closeCard=document.getElementById('close-card'),tree=document.getElementById('holiday-tree'),hero=document.querySelector('.hero'),english=document.getElementById('blessing-en'),german=document.getElementById('blessing-de');
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frames=['assets/seasonal/sleigh-frame-01.webp','assets/seasonal/sleigh-frame-02.webp','assets/seasonal/sleigh-frame-03.webp','assets/seasonal/sleigh-frame-04.webp'],stopFrame='assets/seasonal/sleigh-frame-stop.webp',turnFrame='assets/seasonal/sleigh-frame-turn.webp';
  frames.concat(stopFrame,turnFrame).forEach(src=>{const image=new Image();image.src=src});
  const wishes=[
    {en:'May your Christmas be filled with love, laughter, and light.',de:'Möge dein Weihnachtsfest voller Liebe, Lachen und Licht sein.'},
    {en:'Wishing you a peaceful Christmas and a bright New Year.',de:'Ich wünsche dir ein friedliches Weihnachtsfest und ein strahlendes neues Jahr.'},
    {en:'May the magic of Christmas bring you hope and happiness.',de:'Möge der Zauber der Weihnacht dir Hoffnung und Glück bringen.'},
    {en:'Sending you warmth, joy, and festive cheer.',de:'Ich wünsche dir Wärme, Freude und festliche Stimmung.'},
    {en:'May your home be filled with the joy of the season.',de:'Möge dein Zuhause von weihnachtlicher Freude erfüllt sein.'},
    {en:'Wishing you cozy moments and cherished memories this Christmas.',de:'Ich wünsche dir gemütliche Momente und unvergessliche Erinnerungen zu Weihnachten.'},
    {en:'May the light of Christmas guide you into a wonderful New Year.',de:'Möge dich das Licht der Weihnacht in ein wunderbares neues Jahr begleiten.'},
    {en:'Wishing you peace, love, and plenty of reasons to smile.',de:'Ich wünsche dir Frieden, Liebe und viele Gründe zum Lächeln.'},
    {en:'May your holidays sparkle with kindness and little moments of wonder.',de:'Mögen deine Feiertage voller Herzlichkeit und kleiner Wunder sein.'},
    {en:'May this Christmas bring you closer to the people and dreams you love.',de:'Möge dich dieses Weihnachtsfest den Menschen und Träumen näherbringen, die du liebst.'},
    {en:'May your Christmas shine with warmth, wonder, and love.',de:'Möge dein Weihnachtsfest von Wärme, Staunen und Liebe erfüllt sein.'},
    {en:'Wishing you quiet moments, joyful company, and a grateful heart.',de:'Ich wünsche dir stille Momente, fröhliche Gesellschaft und ein dankbares Herz.'},
    {en:'May the season bring peace to your home and hope to your days.',de:'Möge die Weihnachtszeit Frieden in dein Zuhause und Hoffnung in deine Tage bringen.'},
    {en:'May the glow of Christmas lights brighten every winter evening.',de:'Möge der Glanz der Weihnachtslichter jeden Winterabend erhellen.'},
    {en:'Wishing you laughter around the table and joy in the little things.',de:'Ich wünsche dir Lachen am Tisch und Freude an den kleinen Dingen.'},
    {en:'May kindness find its way to you this Christmas and stay all year.',de:'Möge dich die Weihnachtszeit mit Güte beschenken, die dich durchs ganze Jahr begleitet.'},
    {en:'May your days be merry, your nights peaceful, and your New Year bright.',de:'Mögen deine Tage fröhlich, deine Nächte friedlich und dein neues Jahr strahlend sein.'},
    {en:'May the beauty of the season fill your heart with peace.',de:'Möge die Schönheit der Weihnachtszeit dein Herz mit Frieden erfüllen.'},
    {en:'Sending you a little Christmas magic and a lot of love.',de:'Ich sende dir ein wenig Weihnachtszauber und ganz viel Liebe.'},
    {en:'Wishing you warm hearts, glowing lights, and happy memories.',de:'Ich wünsche dir warme Herzen, leuchtende Lichter und schöne Erinnerungen.'},
    {en:'May every snowflake bring wonder and every candle bring hope.',de:'Möge jede Schneeflocke Staunen und jede Kerze Hoffnung bringen.'},
    {en:'May you feel surrounded by love this Christmas and in the year ahead.',de:'Mögest du dich an Weihnachten und im kommenden Jahr von Liebe umgeben fühlen.'},
    {en:'Wishing you a bright Christmas and a New Year full of fresh beginnings.',de:'Ich wünsche dir ein strahlendes Weihnachtsfest und ein neues Jahr voller neuer Anfänge.'},
    {en:'May the holidays bring comfort, joy, and renewed hope.',de:'Möge der Zauber der Feiertage Geborgenheit, Freude und neue Hoffnung schenken.'},
    {en:'Wishing you a peaceful pause, a joyful celebration, and a beautiful year ahead.',de:'Ich wünsche dir eine friedliche Auszeit, ein fröhliches Fest und ein wunderschönes neues Jahr.'},
    {en:'May your Christmas be full of wonder and wrapped in peace.',de:'Möge dein Weihnachtsfest voller Wunder und von Frieden umgeben sein.'},
    {en:'Here’s to kind wishes, good company, and bright tomorrows.',de:'Auf herzliche Wünsche, liebe Menschen und eine strahlende Zukunft.'}
  ];
  const formatter=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  const parts=date=>Object.fromEntries(formatter.formatToParts(date).filter(p=>p.type!=='literal').map(p=>[p.type,Number(p.value)]));
  const berlinMidnight=(year,month,day)=>{const desired=Date.UTC(year,month-1,day),guessStart=desired;let guess=guessStart;for(let i=0;i<3;i++){const p=parts(new Date(guess)),represented=Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);guess+=desired-represented}return guess};
  let seasonalActive=false,initialized=false,frameTimer,releaseTimer,speechTimer,speechHideTimer,turnTimer,departTimer,endTimer,repeatTimer,cooldownTimer,waitingForClose=false,frameIndex=0,wishIndex=-1;
  const clearFlightTimers=()=>{window.clearInterval(frameTimer);[releaseTimer,speechTimer,speechHideTimer,turnTimer,departTimer,endTimer].forEach(t=>window.clearTimeout(t))};
  const startGallop=()=>{window.clearInterval(frameTimer);frameIndex=0;frame.src=frames[0];frameTimer=window.setInterval(()=>{frameIndex=(frameIndex+1)%frames.length;frame.src=frames[frameIndex]},120)};
  const updateFlightPath=()=>{const r=tree.getBoundingClientRect(),w=flight.offsetWidth,startX=Math.max(0,window.innerWidth-w*.42),startY=Math.max(90,window.innerHeight*.055),targetX=Math.max(8,Math.min(window.innerWidth-w*.7,r.right-8)),targetY=Math.max(80,r.top+r.height*.18),midX=(startX+targetX)/2,midY=(startY+targetY)/2-24;[[ '--start-x',startX],[ '--start-y',startY],[ '--target-x',targetX],[ '--target-y',targetY],[ '--mid-x',midX],[ '--mid-y',midY]].forEach(([name,value])=>flight.style.setProperty(name,`${value}px`))};
  window.addEventListener('resize',updateFlightPath);
  let startDelivery=()=>{};
  const scheduleRepeat=()=>{window.clearTimeout(repeatTimer);if(seasonalActive&&!waitingForClose)repeatTimer=window.setTimeout(()=>{repeatTimer=null;if(!seasonalActive)return;if(!overlay.hidden){waitingForClose=true;return}startDelivery();scheduleRepeat()},60000)};
  const waitUntilCardStaysClosed=()=>{window.clearTimeout(cooldownTimer);if(!seasonalActive||!waitingForClose)return;cooldownTimer=window.setTimeout(()=>{if(!seasonalActive||!waitingForClose||!overlay.hidden)return;waitingForClose=false;startDelivery();scheduleRepeat()},30000)};
  const refresh=()=>{
    const now=new Date(),local=parts(now),active=local.month===12&&local.day<26,becameActive=active&&!seasonalActive;
    seasonalActive=active;document.documentElement.classList.toggle('holiday-active',active);decorations.forEach(item=>{item.hidden=!active});hat.hidden=!active;
    if(!active){overlay.hidden=true;window.clearTimeout(repeatTimer);window.clearTimeout(cooldownTimer);waitingForClose=false}else if(initialized&&becameActive){startDelivery();scheduleRepeat()}
    const next=active?berlinMidnight(local.year,12,26):berlinMidnight(local.month<12?local.year:local.year+1,12,1);
    window.setTimeout(refresh,Math.max(1000,next-now.getTime()+25));
  };
  const renderWish=index=>{wishIndex=(index+wishes.length)%wishes.length;english.textContent=wishes[wishIndex].en;german.textContent=wishes[wishIndex].de};
  const showRandomWish=()=>{let index=Math.floor(Math.random()*wishes.length);if(index===wishIndex)index=(index+1)%wishes.length;renderWish(index)};
  startDelivery=()=>{
    if(!seasonalActive)return;clearFlightTimers();updateFlightPath();gift.classList.remove('arrived','opened');flight.classList.remove('run','speaking','turned');hero.classList.remove('showing-speech');overlay.hidden=true;frame.src=frames[0];
    if(reducedMotion){gift.classList.add('arrived');return}
    void flight.offsetWidth;flight.classList.add('run');startGallop();
    speechTimer=window.setTimeout(()=>{flight.classList.add('speaking');hero.classList.add('showing-speech');speechHideTimer=window.setTimeout(()=>{flight.classList.remove('speaking');hero.classList.remove('showing-speech')},1000)},6500);
    releaseTimer=window.setTimeout(()=>{window.clearInterval(frameTimer);frame.src=stopFrame;gift.classList.add('arrived')},7300);
    turnTimer=window.setTimeout(()=>{frame.src=turnFrame;flight.classList.add('turned')},7900);
    departTimer=window.setTimeout(()=>{flight.classList.remove('speaking');hero.classList.remove('showing-speech');frame.src=frames[0];startGallop()},8600);
    endTimer=window.setTimeout(()=>window.clearInterval(frameTimer),13100);
  };
  refresh();initialized=true;if(seasonalActive){startDelivery();scheduleRepeat()}
  gift.addEventListener('click',()=>{window.clearTimeout(cooldownTimer);showRandomWish();gift.classList.add('opened');window.setTimeout(()=>{overlay.hidden=false;closeCard.focus()},420)});
  const closeGreeting=()=>{overlay.hidden=true;gift.classList.remove('opened');gift.focus();if(waitingForClose)waitUntilCardStaysClosed()};
  closeCard.addEventListener('click',closeGreeting);overlay.addEventListener('click',event=>{if(event.target===overlay)closeGreeting()});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!overlay.hidden)closeGreeting()});
})();
