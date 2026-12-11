(() => {
  'use strict';
  if (document.getElementById('aw')) return;
  const local = ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname);
  const cfg = window.NODE_CONFIG;
  const host = cfg.tailnetHost || '';
  const dashboardUrl = cfg.publicUrl || location.origin + '/';
  const base = local ? 'http://127.0.0.1' : (host ? 'https://' + host : location.origin);
  const cockpit = cfg.cockpitUrl || (local ? 'https://127.0.0.1:9090' : 'about:blank');
  const netdata = cfg.netdataUrl || (local ? 'http://127.0.0.1:19999' : 'about:blank');
  const localApi = 'http://127.0.0.1:' + cfg.modelPort + '/v1';
  const remoteApi = cfg.modelRemoteUrl || '';
  const modelApi = local ? localApi : (remoteApi || localApi);
  const sshAlias = cfg.platform==='windows'?'windows-dev':'ubuntu-dev';
  const sshConfig = ip => ip ? ['Host '+sshAlias,'    HostName '+ip,'    User '+cfg.sshUser,
    '    Port 22','    ServerAliveInterval 30','    ServerAliveCountMax 3'].join('\n') : '';
  const sshCommand = ip => ip ? 'ssh -l '+cfg.sshUser+' '+ip : '';
  const paths = {
    logo:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M7 8h3l2 4 2-4h3M7 16h10M9 16v2m6-2v2"/>',
    home:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    cpu:'<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3"/>',
    gpu:'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="11" cy="12" r="4"/><path d="M11 8v4l3 2M21 10h2m-2 4h2M5 18v2h10v-2"/>',
    ram:'<rect x="3" y="6" width="18" height="11" rx="2"/><path d="M6 10v3m4-3v3m4-3v3m4-3v3M6 17v3m4-3v3m4-3v3m4-3v3"/>',
    disk:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="12" cy="11" r="4"/><path d="M12 11l3 3m2 3h1"/>',
    chart:'<path d="M3 3v18h18M6 16l5-6 4 3 5-7"/>',
    server:'<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01M11 7.5h6M11 16.5h6"/>',
    terminal:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m7 9 3 3-3 3m5 1h5"/>',
    folder:'<path d="M3 19V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
    network:'<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M12 7.6V12L5 15.5m7-3.5 7 3.5"/>',
    shield:'<path d="M12 2 21 6v6c0 5-4 8-9 10-5-2-9-5-9-10V6l9-4Z"/><path d="m8 12 3 3 5-6"/>',
    code:'<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-14-2 16"/>',
    ai:'<path d="M9 4 6 7l1 4-3 2 2 4 4 1 2 4 2-4 4-1 2-4-3-2 1-4-3-3H9Zm3 1v16M6 7l6 3 6-3M6 17l6-3 6 3"/>',
    refresh:'<path d="M20 7v6h-6M4 17v-6h6"/><path d="M6 7a7 7 0 0 1 12-1l2 7M4 11l2 7a7 7 0 0 0 12-1"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
    exit:'<path d="M10 3H5v18h5m4-5 4-4-4-4m-6 4h10"/>',
    copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
    arrow:'<path d="M7 17 17 7m-8 0h8v8"/>',
    stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',
    play:'<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4Z"/>',
    alert:'<path d="M12 3 2 20h20L12 3Z"/><path d="M12 9v5m0 3h.01"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
  };
  const strataIcons={"chat": "chat", "settings": "settings", "image": "image", "home": "gauge", "cpu": "cpu", "gpu": "gpu", "ram": "memory", "disk": "disk", "chart": "activity", "server": "layers", "network": "link", "shield": "check", "code": "link", "ai": "experts", "refresh": "refresh", "sun": "sun", "moon": "moon", "layers": "layers", "thermometer": "thermometer", "bolt": "bolt", "link": "link", "copy": "copy", "stop": "stop", "alert": "warning", "clock": "clock"};
  const svg = name => strataIcons[name]?`<svg class="st-icon st-icon--sm" aria-hidden="true"><use href="#i-${strataIcons[name]}"/></svg>`: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.server}</svg>`;
  const icon = (name, color='var(--cyan)') => `<span class="aw-icon" style="--accent:${color}">${svg(name)}</span>`;
  const metric = (key, label, type, color) => `<a href="#aw-${key==='disk'?'infra/disk':'monitor/'+key}" class="aw-card st-card aw-metric metric-card" style="--accent:${color}"><div class="st-metric"><div class="aw-metric-top">${icon(type,color)}<span class="aw-metric-label st-metric__label">${label}</span></div><div class="aw-metric-value st-metric__value"><span id="aw-${key}-val">—</span><small>%</small></div><div id="aw-${key}-detail" class="aw-metric-detail st-metric__sub">正在读取</div><svg class="aw-spark st-metric__spark" viewBox="0 0 115 44" preserveAspectRatio="none" aria-hidden="true"><path id="aw-${key}-spark-area" fill="currentColor" opacity=".12"/><path id="aw-${key}-spark" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg><div class="aw-progress st-progress" aria-hidden="true"><span id="aw-${key}-bar"></span></div></div></a>`;
  const extraMetric=(id,label,iconName,unit,destination)=>`<a href="#aw-${destination==='infra'?'infra':'monitor/'+destination}" class="aw-card st-card aw-metric metric-card extra-metric" style="--accent:var(--st-accent)"><div class="st-metric"><span class="st-metric__label">${svg(iconName)}${label}</span><div class="aw-metric-value st-metric__value"><span id="aw-extra-${id}">—</span><small>${unit}</small></div><span class="st-metric__sub" id="aw-extra-${id}-sub"></span><svg class="st-metric__spark extra-spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true"><path class="area" fill="currentColor" opacity=".12"/><path class="line" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg></div></a>`;
  const service = (name, desc, path, i, status, color='var(--cyan)') => `<a href="${path}" class="aw-service" target="${path.startsWith('codex:')?'_self':'_blank'}" rel="noopener noreferrer">${icon(i,color)}<div class="aw-service-body"><strong>${name}</strong><small>${desc}</small></div>${status?`<span id="aw-status-${status}" class="aw-service-status"><i class="aw-dot st-pill__dot"></i><span>检查中</span></span>`:`<span class="aw-arrow">${svg('arrow')}</span>`}</a>`;
  const copy = (key, label='复制') => `<button class="aw-btn st-btn st-btn--secondary" type="button" data-copy="${key}">${svg('copy')}${label}</button>`;
  const actions = (id, hero=false) => ['start','stop','restart'].map((verb,i) => {
    const label = ['启动','停止','重启'][i]+(hero && verb==='start'?'模型':'');
    return `<button type="button" class="st-btn ${verb==='start'?'st-btn--primary':verb==='stop'?'st-btn--danger':'st-btn--secondary'}" data-unit="${id}" data-verb="${verb}" disabled>${label}</button>`;
  }).join('');
  const unitRow=(id,name,desc,type)=>`<div class="unit-row">${icon(type)}<div class="unit-name"><strong>${name}</strong><small>${desc}</small>${['netdata','cockpit'].includes(id)?`<small class="unit-access" id="aw-access-${id}" hidden>需要管理员授权</small>`:''}</div><span class="unit-state st-badge"><i class="studio-led"></i><span data-state="${id}">检查中</span></span><div class="unit-ops">${actions(id)}</div></div>`;
  const root = document.createElement('div');root.id='aw';root.dataset.strataEnabled=String(cfg.strataEnabled);root.dataset.platform=cfg.platform;root.innerHTML = `<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><symbol id="i-chat" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M21 11.5C21 16.194 16.971 20 12 20C10.8 20 9.65 19.78 8.6 19.37L4 20.5L5.2 16.8C3.83 15.34 3 13.5 3 11.5C3 6.806 7.029 3 12 3C16.971 3 21 6.806 21 11.5Z" fill="currentColor"></path><path d="M21 11.5C21 16.194 16.971 20 12 20C10.8 20 9.65 19.78 8.6 19.37L4 20.5L5.2 16.8C3.83 15.34 3 13.5 3 11.5C3 6.806 7.029 3 12 3C16.971 3 21 6.806 21 11.5Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M8 11.5H8.01M12 11.5H12.01M16 11.5H16.01" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-activity" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M2 12C2 7.286 2 4.929 3.464 3.464C4.929 2 7.286 2 12 2C16.714 2 19.071 2 20.536 3.464C22 4.929 22 7.286 22 12C22 16.714 22 19.071 20.536 20.536C19.071 22 16.714 22 12 22C7.286 22 4.929 22 3.464 20.536C2 19.071 2 16.714 2 12Z" fill="currentColor"></path><path d="M2 12C2 7.286 2 4.929 3.464 3.464C4.929 2 7.286 2 12 2C16.714 2 19.071 2 20.536 3.464C22 4.929 22 7.286 22 12C22 16.714 22 19.071 20.536 20.536C19.071 22 16.714 22 12 22C7.286 22 4.929 22 3.464 20.536C2 19.071 2 16.714 2 12Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M6 12.5H8.5L10.5 8L13.5 16L15.5 11.5H18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-settings" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M12.22 2H11.78A2 2 0 0 0 9.78 4V4.18A2 2 0 0 1 8.78 5.91L8.35 6.16A2 2 0 0 1 6.35 6.16L6.2 6.08A2 2 0 0 0 3.47 6.81L3.25 7.19A2 2 0 0 0 3.98 9.92L4.13 10.02A2 2 0 0 1 5.13 11.74V12.25A2 2 0 0 1 4.13 13.99L3.98 14.08A2 2 0 0 0 3.25 16.81L3.47 17.19A2 2 0 0 0 6.2 17.92L6.35 17.84A2 2 0 0 1 8.35 17.84L8.78 18.09A2 2 0 0 1 9.78 19.82V20A2 2 0 0 0 11.78 22H12.22A2 2 0 0 0 14.22 20V19.82A2 2 0 0 1 15.22 18.09L15.65 17.84A2 2 0 0 1 17.65 17.84L17.8 17.92A2 2 0 0 0 20.53 17.19L20.75 16.8A2 2 0 0 0 20.02 14.07L19.87 13.99A2 2 0 0 1 18.87 12.25V11.75A2 2 0 0 1 19.87 10.01L20.02 9.92A2 2 0 0 0 20.75 7.19L20.53 6.81A2 2 0 0 0 17.8 6.08L17.65 6.16A2 2 0 0 1 15.65 6.16L15.22 5.91A2 2 0 0 1 14.22 4.18V4A2 2 0 0 0 12.22 2Z" fill="currentColor"></path><path d="M12.22 2H11.78A2 2 0 0 0 9.78 4V4.18A2 2 0 0 1 8.78 5.91L8.35 6.16A2 2 0 0 1 6.35 6.16L6.2 6.08A2 2 0 0 0 3.47 6.81L3.25 7.19A2 2 0 0 0 3.98 9.92L4.13 10.02A2 2 0 0 1 5.13 11.74V12.25A2 2 0 0 1 4.13 13.99L3.98 14.08A2 2 0 0 0 3.25 16.81L3.47 17.19A2 2 0 0 0 6.2 17.92L6.35 17.84A2 2 0 0 1 8.35 17.84L8.78 18.09A2 2 0 0 1 9.78 19.82V20A2 2 0 0 0 11.78 22H12.22A2 2 0 0 0 14.22 20V19.82A2 2 0 0 1 15.22 18.09L15.65 17.84A2 2 0 0 1 17.65 17.84L17.8 17.92A2 2 0 0 0 20.53 17.19L20.75 16.8A2 2 0 0 0 20.02 14.07L19.87 13.99A2 2 0 0 1 18.87 12.25V11.75A2 2 0 0 1 19.87 10.01L20.02 9.92A2 2 0 0 0 20.75 7.19L20.53 6.81A2 2 0 0 0 17.8 6.08L17.65 6.16A2 2 0 0 1 15.65 6.16L15.22 5.91A2 2 0 0 1 14.22 4.18V4A2 2 0 0 0 12.22 2Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M15 12C15 13.6569 13.6569 15 12 15C10.3431 15 9 13.6569 9 12C9 10.3431 10.3431 9 12 9C13.6569 9 15 10.3431 15 12Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-gpu" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M2 7.5C2 6.12 3.12 5 4.5 5H19.5C20.88 5 22 6.12 22 7.5V15.5C22 16.88 20.88 18 19.5 18H4.5C3.12 18 2 16.88 2 15.5V7.5Z" fill="currentColor"></path><path d="M2 7.5C2 6.12 3.12 5 4.5 5H19.5C20.88 5 22 6.12 22 7.5V15.5C22 16.88 20.88 18 19.5 18H4.5C3.12 18 2 16.88 2 15.5V7.5Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M12.5 11.5C12.5 13.433 10.933 15 9 15C7.067 15 5.5 13.433 5.5 11.5C5.5 9.567 7.067 8 9 8C10.933 8 12.5 9.567 12.5 11.5Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M16 9V14M19 9V14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M6 18V20.5M10 18V20.5M14 18V20.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-cpu" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M6 9C6 7.343 7.343 6 9 6H15C16.657 6 18 7.343 18 9V15C18 16.657 16.657 18 15 18H9C7.343 18 6 16.657 6 15V9Z" fill="currentColor"></path><path d="M6 9C6 7.343 7.343 6 9 6H15C16.657 6 18 7.343 18 9V15C18 16.657 16.657 18 15 18H9C7.343 18 6 16.657 6 15V9Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M10 11C10 10.448 10.448 10 11 10H13C13.552 10 14 10.448 14 11V13C14 13.552 13.552 14 13 14H11C10.448 14 10 13.552 10 13V11Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M9.5 2.5V6M14.5 2.5V6M9.5 18V21.5M14.5 18V21.5M2.5 9.5H6M2.5 14.5H6M18 9.5H21.5M18 14.5H21.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-memory" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M2 8C2 6.895 2.895 6 4 6H20C21.105 6 22 6.895 22 8V15H2V8Z" fill="currentColor"></path><path d="M2 8C2 6.895 2.895 6 4 6H20C21.105 6 22 6.895 22 8V15H2V8Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M6 9.5V11.5M10 9.5V11.5M14 9.5V11.5M18 9.5V11.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M4 15V18M8 15V18M12 15V18M16 15V18M20 15V18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-disk" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M2 9C2 7.343 3.343 6 5 6H19C20.657 6 22 7.343 22 9V15C22 16.657 20.657 18 19 18H5C3.343 18 2 16.657 2 15V9Z" fill="currentColor"></path><path d="M2 9C2 7.343 3.343 6 5 6H19C20.657 6 22 7.343 22 9V15C22 16.657 20.657 18 19 18H5C3.343 18 2 16.657 2 15V9Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M6 12H12.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M17.5 12H17.51" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-thermometer" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M14 14.76V5C14 3.895 13.105 3 12 3C10.895 3 10 3.895 10 5V14.76C8.8 15.45 8 16.73 8 18.2C8 20.4 9.8 22 12 22C14.2 22 16 20.4 16 18.2C16 16.73 15.2 15.45 14 14.76Z" fill="currentColor"></path><path d="M14 14.76V5C14 3.895 13.105 3 12 3C10.895 3 10 3.895 10 5V14.76C8.8 15.45 8 16.73 8 18.2C8 20.4 9.8 22 12 22C14.2 22 16 20.4 16 18.2C16 16.73 15.2 15.45 14 14.76Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M12 17.5V9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-bolt" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M13 2L4 14H11L10 22L20 9.5H13L13 2Z" fill="currentColor"></path><path d="M13 2L4 14H11L10 22L20 9.5H13L13 2Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-link" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M8.46 20.06L14.26 14.26A3.2 3.2 0 0 0 9.74 9.74L3.94 15.54A3.2 3.2 0 0 0 8.46 20.06Z" fill="currentColor"></path><path d="M10 13C10.43 13.57 10.98 14.05 11.61 14.39C12.24 14.74 12.93 14.94 13.65 14.99C14.36 15.04 15.08 14.94 15.75 14.69C16.42 14.44 17.03 14.05 17.54 13.54L20.54 10.54C21.45 9.6 21.95 8.33 21.94 7.02C21.93 5.71 21.41 4.46 20.48 3.53C19.55 2.6 18.3 2.08 16.99 2.07C15.68 2.06 14.41 2.56 13.47 3.47L11.75 5.18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M14 11C13.57 10.43 13.02 9.95 12.39 9.61C11.76 9.26 11.07 9.06 10.35 9.01C9.64 8.96 8.92 9.06 8.25 9.31C7.58 9.56 6.97 9.95 6.46 10.46L3.46 13.46C2.55 14.4 2.05 15.67 2.06 16.98C2.07 18.29 2.59 19.54 3.52 20.47C4.45 21.4 5.7 21.92 7.01 21.93C8.32 21.94 9.59 21.44 10.53 20.53L12.24 18.82" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-clock" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" fill="currentColor"></path><path d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M12 7V12L15 14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-gauge" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M2 15C2 9.477 6.477 5 12 5C17.523 5 22 9.477 22 15C22 16.5 21.7 17.8 21.1 19H2.9C2.3 17.8 2 16.5 2 15Z" fill="currentColor"></path><path d="M2 15C2 9.477 6.477 5 12 5C17.523 5 22 9.477 22 15C22 16.5 21.7 17.8 21.1 19H2.9C2.3 17.8 2 16.5 2 15Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M12 15L16 10.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M13 15C13 15.552 12.552 16 12 16C11.448 16 11 15.552 11 15C11 14.448 11.448 14 12 14C12.552 14 13 14.448 13 15Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-layers" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M12 3L22 8L12 13L2 8L12 3Z" fill="currentColor"></path><path d="M12 3L22 8L12 13L2 8L12 3Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M2 12L12 17L22 12" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M2 16L12 21L22 16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-experts" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M3 5.5C3 4.119 4.119 3 5.5 3H6.5C7.881 3 9 4.119 9 5.5V6.5C9 7.881 7.881 9 6.5 9H5.5C4.119 9 3 7.881 3 6.5V5.5Z" fill="currentColor"></path><path opacity="0.12" d="M15 17.5C15 16.119 16.119 15 17.5 15H18.5C19.881 15 21 16.119 21 17.5V18.5C21 19.881 19.881 21 18.5 21H17.5C16.119 21 15 19.881 15 18.5V17.5Z" fill="currentColor"></path><path d="M3 5.5C3 4.119 4.119 3 5.5 3H6.5C7.881 3 9 4.119 9 5.5V6.5C9 7.881 7.881 9 6.5 9H5.5C4.119 9 3 7.881 3 6.5V5.5Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M15 5.5C15 4.119 16.119 3 17.5 3H18.5C19.881 3 21 4.119 21 5.5V6.5C21 7.881 19.881 9 18.5 9H17.5C16.119 9 15 7.881 15 6.5V5.5Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M3 17.5C3 16.119 4.119 15 5.5 15H6.5C7.881 15 9 16.119 9 17.5V18.5C9 19.881 7.881 21 6.5 21H5.5C4.119 21 3 19.881 3 18.5V17.5Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M15 17.5C15 16.119 16.119 15 17.5 15H18.5C19.881 15 21 16.119 21 17.5V18.5C21 19.881 19.881 21 18.5 21H17.5C16.119 21 15 19.881 15 18.5V17.5Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-send" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M21 3L2 10L10 13.5L13.5 21L21 3Z" fill="currentColor"></path><path d="M21 3L2 10L10 13.5L13.5 21L21 3Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M10 13.5L21 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-stop" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M5 8C5 6.343 6.343 5 8 5H16C17.657 5 19 6.343 19 8V16C19 17.657 17.657 19 16 19H8C6.343 19 5 17.657 5 16V8Z" fill="currentColor"></path><path d="M5 8C5 6.343 6.343 5 8 5H16C17.657 5 19 6.343 19 8V16C19 17.657 17.657 19 16 19H8C6.343 19 5 17.657 5 16V8Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-attach" viewBox="0 0 24 24" fill="none"><path d="M21.44 11.05L12.25 20.24A6 6 0 0 1 3.76 11.75L12.33 3.18A4 4 0 1 1 18 8.84L9.41 17.41A2 2 0 0 1 6.58 14.58L15.07 6.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-image" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M3 7C3 4.791 4.791 3 7 3H17C19.209 3 21 4.791 21 7V17C21 19.209 19.209 21 17 21H7C4.791 21 3 19.209 3 17V7Z" fill="currentColor"></path><path d="M3 7C3 4.791 4.791 3 7 3H17C19.209 3 21 4.791 21 7V17C21 19.209 19.209 21 17 21H7C4.791 21 3 19.209 3 17V7Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M10 8.5C10 9.328 9.328 10 8.5 10C7.672 10 7 9.328 7 8.5C7 7.672 7.672 7 8.5 7C9.328 7 10 7.672 10 8.5Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M3.5 17.5L8 13L11 16L15 12L20.5 17.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-copy" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M8 10C8 8.895 8.895 8 10 8H18C19.105 8 20 8.895 20 10V18C20 19.105 19.105 20 18 20H10C8.895 20 8 19.105 8 18V10Z" fill="currentColor"></path><path d="M8 10C8 8.895 8.895 8 10 8H18C19.105 8 20 8.895 20 10V18C20 19.105 19.105 20 18 20H10C8.895 20 8 19.105 8 18V10Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M16 8V6C16 4.895 15.105 4 14 4H6C4.895 4 4 4.895 4 6V14C4 15.105 4.895 16 6 16H8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-check" viewBox="0 0 24 24" fill="none"><path d="M4.5 12.5L9.5 17.5L19.5 6.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-trash" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M5 6L6 19C6.08 20.1 7 21 8.1 21H15.9C17 21 17.92 20.1 18 19L19 6H5Z" fill="currentColor"></path><path d="M5 6L6 19C6.08 20.1 7 21 8.1 21H15.9C17 21 17.92 20.1 18 19L19 6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M3 6H21" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M9 6V4.5C9 3.672 9.672 3 10.5 3H13.5C14.328 3 15 3.672 15 4.5V6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M10 10.5V16.5M14 10.5V16.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-new-chat" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M21 11.5C21 16.194 16.971 20 12 20C10.8 20 9.65 19.78 8.6 19.37L4 20.5L5.2 16.8C3.83 15.34 3 13.5 3 11.5C3 6.806 7.029 3 12 3C16.971 3 21 6.806 21 11.5Z" fill="currentColor"></path><path d="M21 11.5C21 16.194 16.971 20 12 20C10.8 20 9.65 19.78 8.6 19.37L4 20.5L5.2 16.8C3.83 15.34 3 13.5 3 11.5C3 6.806 7.029 3 12 3C16.971 3 21 6.806 21 11.5Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M12 8.5V14.5M9 11.5H15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-edit" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M17.66 6.34L19.07 7.75A2 2 0 0 1 19.07 10.57L7.5 22.14L3.86 22.97L4.69 19.33L16.26 7.76A2 2 0 0 1 17.66 6.34Z" fill="currentColor"></path><path d="M17.66 6.34L19.07 7.75A2 2 0 0 1 19.07 10.57L7.5 22.14L3.86 22.97L4.69 19.33L16.26 7.76A2 2 0 0 1 17.66 6.34Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M14.83 9.17L16.24 10.58" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-chevron" viewBox="0 0 24 24" fill="none"><path d="M6 9L12 15L18 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-thinking" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M12 2.5C8.41 2.5 5.5 5.41 5.5 9C5.5 11.3 6.7 13.3 8.5 14.5V16.5C8.5 17.05 8.95 17.5 9.5 17.5H14.5C15.05 17.5 15.5 17.05 15.5 16.5V14.5C17.3 13.3 18.5 11.3 18.5 9C18.5 5.41 15.59 2.5 12 2.5Z" fill="currentColor"></path><path d="M12 2.5C8.41 2.5 5.5 5.41 5.5 9C5.5 11.3 6.7 13.3 8.5 14.5V16.5C8.5 17.05 8.95 17.5 9.5 17.5H14.5C15.05 17.5 15.5 17.05 15.5 16.5V14.5C17.3 13.3 18.5 11.3 18.5 9C18.5 5.41 15.59 2.5 12 2.5Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M9.5 20.5H14.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-tool" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M14.7 6.3A1 1 0 0 0 14.7 7.7L16.3 9.3A1 1 0 0 0 17.7 9.3L21.47 5.53A6 6 0 0 1 13.53 13.47L6.62 20.38A2.12 2.12 0 0 1 3.62 17.38L10.53 10.47A6 6 0 0 1 18.47 2.53L14.71 6.29Z" fill="currentColor"></path><path d="M14.7 6.3A1 1 0 0 0 14.7 7.7L16.3 9.3A1 1 0 0 0 17.7 9.3L21.47 5.53A6 6 0 0 1 13.53 13.47L6.62 20.38A2.12 2.12 0 0 1 3.62 17.38L10.53 10.47A6 6 0 0 1 18.47 2.53L14.71 6.29Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-download" viewBox="0 0 24 24" fill="none"><path d="M4 15V17C4 18.657 5.343 20 7 20H17C18.657 20 20 18.657 20 17V15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M12 4V14M12 14L8 10M12 14L16 10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-warning" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M10.24 3.99L2.4 17.5C1.62 18.83 2.58 20.5 4.12 20.5H19.88C21.42 20.5 22.38 18.83 21.6 17.5L13.76 3.99C12.98 2.66 11.02 2.66 10.24 3.99Z" fill="currentColor"></path><path d="M10.24 3.99L2.4 17.5C1.62 18.83 2.58 20.5 4.12 20.5H19.88C21.42 20.5 22.38 18.83 21.6 17.5L13.76 3.99C12.98 2.66 11.02 2.66 10.24 3.99Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M12 9V13M12 16.5H12.01" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-error" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" fill="currentColor"></path><path d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M15 9L9 15M9 9L15 15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-info" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" fill="currentColor"></path><path d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M12 11V16.5M12 7.5H12.01" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-refresh" viewBox="0 0 24 24" fill="none"><path d="M21 12A9 9 0 1 1 18.36 5.64L21 8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M21 3V8H16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-sun" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M16 12C16 14.209 14.209 16 12 16C9.791 16 8 14.209 8 12C8 9.791 9.791 8 12 8C14.209 8 16 9.791 16 12Z" fill="currentColor"></path><path d="M16 12C16 14.209 14.209 16 12 16C9.791 16 8 14.209 8 12C8 9.791 9.791 8 12 8C14.209 8 16 9.791 16 12Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path><path d="M12 2V4M12 20V22M4.93 4.93L6.34 6.34M17.66 17.66L19.07 19.07M2 12H4M20 12H22M4.93 19.07L6.34 17.66M17.66 6.34L19.07 4.93" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol><symbol id="i-moon" viewBox="0 0 24 24" fill="none"><path opacity="0.12" d="M21 12.79A9 9 0 1 1 11.21 3A7 7 0 0 0 21 12.79Z" fill="currentColor"></path><path d="M21 12.79A9 9 0 1 1 11.21 3A7 7 0 0 0 21 12.79Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path></symbol></svg><div class="aw-shell">
   <aside class="aw-sidebar st-header"><div class="aw-brand st-header__brand">Node</div><nav aria-label="控制中心导航"><div class="aw-nav st-tabs"><a href="#aw-overview" class="active">${svg('home')} 总览</a><a href="#aw-monitor" id="tab-btn-monitor" data-ai-tab="monitor">${svg('chart')} 监控中心</a><a href="#aw-infra">${svg('disk')} 硬件 · 存储</a><a href="#aw-services">${svg('server')} 服务管理</a><a href="#aw-strata">${svg('ai')} ${cfg.strataEnabled?'Strata':'模型'}</a><a href="#aw-remote">${svg('code')} 远程开发</a></div></nav><div class="aw-sidebar-foot"><span class="aw-pill st-pill"><i class="aw-dot st-pill__dot"></i>${local?'本机控制台':'Tailscale 私有连接'}</span><small>HOST</small><strong id="aw-host-name">—</strong><small id="aw-os">Linux</small></div></aside>
   <main class="aw-main"><header class="aw-topbar"><div class="aw-crumb">工作站 <span>/</span> <b>控制中心</b><span class="studio-date" id="aw-updated"></span></div><div class="aw-top-actions"><span id="aw-live-state" class="aw-pill st-pill"><i class="aw-dot st-pill__dot"></i> 实时同步</span><button id="aw-toggle-live" class="aw-btn st-btn st-btn--secondary" type="button">暂停</button><button id="aw-refresh" class="aw-btn st-btn st-btn--primary aw-primary" type="button" title="立即刷新">${svg('refresh')} 刷新</button><button id="aw-theme" class="aw-btn st-btn st-btn--secondary" type="button" title="切换主题" aria-label="切换主题">${svg('sun')}</button><button id="aw-signout" class="aw-btn st-btn st-btn--secondary" type="button" title="退出工作站">${svg('exit')} 退出</button></div></header>
<div class="console-heading st-card state-card"><div class="state-card__head"><h1 class="card-title" id="aw-page-title">工作站总览</h1><span id="aw-online" class="aw-pill st-pill">连接中</span><span class="unit-state st-badge"><i class="studio-led"></i><span>本地模型</span><span data-state="model">检查中</span></span></div><div class="state-card__row"><span id="aw-node-health">正在读取服务状态</span><span class="console-updated" id="aw-heading-updated"></span></div></div>   <section id="aw-overview" aria-label="工作站总览">
    <div class="overview-dashboard-grid">
      <article class="aw-card st-card overview-host">
        <div class="overview-host-identity">${icon('server')}<div><strong id="aw-overview-host">—</strong><span class="overview-host-meta"><span id="aw-overview-os">Ubuntu</span><a class="console-link" href="#aw-infra">硬件详情 ${svg('arrow')}</a></span></div><div class="overview-host-runtime">${svg('clock')}<div><span>连续运行</span><strong id="aw-uptime">—</strong></div></div></div>
        <div class="overview-capabilities" aria-label="硬件配置">
          <div>${svg('cpu')}<div><span>处理器</span><strong id="aw-overview-cpu">—</strong><small id="aw-overview-cores">—</small></div></div>
          <div>${svg('gpu')}<div><span>显卡</span><strong id="aw-overview-gpu">—</strong><small id="aw-overview-vram">—</small></div></div>
          <div>${svg('ram')}<div><span>物理内存</span><strong id="aw-overview-ram">—</strong><small>系统内存</small></div></div>
          <div>${svg('disk')}<div><span>系统存储</span><strong id="aw-overview-disk">—</strong><small>根文件系统</small></div></div>
        </div>
        <div class="overview-connection">
          <div>${svg('network')}<div><span>Tailscale</span><strong id="aw-summary-net">—</strong></div></div>
          <div>${svg('terminal')}<div><span>远程 SSH</span><strong id="aw-overview-ssh">—</strong></div></div>
          <a class="aw-btn st-btn st-btn--secondary" href="#aw-remote">连接信息 ${svg('arrow')}</a>
        </div>
      </article>
      <article class="aw-card st-card service-summary overview-services">
        <div class="remote-panel-heading overview-services-heading">${icon('server')}<div><h3>服务状态</h3><p>工作站运行状态</p></div><a class="console-link" href="#aw-services">管理服务 ${svg('arrow')}</a></div><div class="overview-service-list">
        ${[['model','本地模型','ai'],['metrics','主机遥测','cpu'],['netdata','Netdata','chart'],['cockpit','Cockpit','server']].map(([id,name,glyph])=>`<div class="service-line">${svg(glyph)}<strong>${name}</strong><span class="unit-state st-badge"><i class="studio-led"></i><span data-state="${id}">检查中</span></span></div>`).join('')}
        ${[['homepage','本机控制台','home'],['remote','远程控制台','network']].map(([id,name,glyph])=>`<div class="service-line">${svg(glyph)}<strong>${name}</strong><span class="unit-state st-badge" id="aw-overview-${id}-state"><i class="studio-led"></i><span>检查中</span></span></div>`).join('')}
      </div></article>
    </div>
    <div class="overview-notice" id="aw-overview-alerts" hidden>
      ${svg('alert')}<div><strong>需要关注</strong><span id="aw-overview-alert-text"></span></div><a href="#aw-services">查看告警 ${svg('arrow')}</a>
    </div>
    <div class="overview-section-caption overview-workspace-caption"><h2>常用操作</h2><span>进入工作空间</span></div>
    <div class="overview-shortcuts" aria-label="常用操作">
      ${[
        ['monitor','监控中心','查看实时资源、推理性能与历史趋势','chart','系统'],
        ['services','服务管理','启动、停止、重启本地服务','server','系统'],
        ['infra','硬件与存储','查看硬件清单与磁盘挂载','disk','系统'],
        ['strata',cfg.strataEnabled?'Strata':'模型设置','管理模型与推理配置','settings','AI'],
        ['remote','远程连接','查看 SSH、Codex 配置','terminal','开发'],
        ['services/tailscale','私有网络','查看 Tailscale 连接与在线设备','network','开发']
      ].map(([route,title,description,glyph,category])=>`<a class="aw-card st-card overview-shortcut" href="#aw-${route}">${icon(glyph)}<div><small class="shortcut-category">${category}</small><strong>${title}</strong><span>${description}</span></div><span class="shortcut-arrow">${svg('arrow')}</span></a>`).join('')}
    </div>
   </section>
<div id="aw-performance-chart" hidden><article class="aw-card st-card aw-history"><div class="aw-card-title"><div><h3>资源趋势</h3><small>过去 15 分钟 · 利用率</small></div><div class="aw-legend" aria-label="图例"><button data-series="cpu" aria-pressed="true"><i style="--accent:var(--blue)"></i>CPU</button><button data-series="gpu" aria-pressed="true"><i style="--accent:var(--cyan)"></i>GPU</button><button data-series="ram" aria-pressed="true"><i style="--accent:var(--violet)"></i>RAM</button></div></div><div class="aw-chart"><svg viewBox="0 0 630 175" preserveAspectRatio="none" role="img" aria-label="最近十五分钟 CPU、GPU 和内存使用率折线图"><g>${[0,25,50,75,100].map(n=>`<line class="grid" x1="34" y1="${10+(100-n)*1.38}" x2="626" y2="${10+(100-n)*1.38}"/><text x="0" y="${13+(100-n)*1.38}">${n}%</text>`).join('')}<text x="34" y="170">15分钟前</text><text x="300" y="170">7分钟前</text><text x="604" y="170">现在</text></g><defs><linearGradient id="aw-line-wash" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="var(--st-info)" stop-opacity=".18"/><stop offset="1" stop-color="var(--st-info)" stop-opacity=".01"/></linearGradient></defs><path id="aw-chart-fill-cpu" fill="url(#aw-line-wash)" aria-hidden="true"/><path class="series cpu" id="aw-chart-cpu"/><path class="series gpu" id="aw-chart-gpu"/><path class="series ram" id="aw-chart-ram"/></svg></div></article></div>   <section id="aw-threads" class="aw-section" aria-label="处理器线程负载" style="margin-top:13px"><article class="aw-card st-card aw-core-card"><div class="aw-card-title"><div><h3>CPU 线程负载</h3><small>每个逻辑线程的当前利用率 · 悬停查看详情</small></div><span class="aw-pill st-pill" id="aw-core-count">32 线程</span></div><div id="aw-core-grid" class="aw-core-grid"><span class="aw-subtle">正在采集...</span></div></article></section>
   <section id="aw-infra" class="aw-section control-layout" aria-label="硬件与存储"><div class="control-grid"><article class="aw-card st-card inventory"><div class="remote-panel-heading">${icon("cpu")}<div><h3>硬件清单</h3><p>已安装的物理设备与规格</p></div></div><dl class="console-list"><div><dt>主板</dt><dd><span id="aw-board-info">—</span></dd></div><div><dt>处理器</dt><dd><span id="aw-cpu-info">—</span></dd></div><div><dt>独立显卡</dt><dd><span id="aw-gpu-info">—</span></dd></div><div><dt>物理内存</dt><dd><span id="aw-ram-info">—</span></dd></div><div><dt>系统盘</dt><dd><span id="aw-disk-info">—</span></dd></div></dl></article><article class="aw-card st-card"><div class="remote-panel-heading">${icon("disk")}<div><h3>磁盘与挂载</h3><p>文件系统容量及挂载路径</p></div><a href="${cockpit}/storage" target="_blank" rel="noopener noreferrer" class="aw-btn st-btn st-btn--secondary">磁盘管理 ${svg('arrow')}</a></div><div id="aw-disks"><span class="aw-subtle">正在读取磁盘...</span></div></article></div></section>   <section id="aw-services" class="aw-section control-layout" aria-label="服务管理"><div class="control-grid services-grid"><article class="aw-card st-card service-control-panel"><div class="remote-panel-heading">${icon('server')}<div><h3>运行服务</h3><p>统一控制模型与工作站服务</p></div><span id="aw-health" class="aw-pill st-pill">检查中</span></div><div class="units-summary"><div class="units-primary"><span>运行中的服务</span><div><strong id="aw-units-active">—</strong><small> / <b id="aw-units-total">—</b></small></div></div><div class="units-secondary"><span>已停止</span><div><strong id="aw-units-idle">—</strong></div></div><div class="units-secondary"><span>其他状态</span><div><strong id="aw-units-other">—</strong></div></div></div><div id="aw-alerts" class="aw-alerts"></div><div class="studio-units" id="aw-model-panel">${unitRow('model','本地模型','OpenAI 兼容推理服务','ai')}${unitRow('metrics','主机遥测','仪表盘资源指标采集','cpu')}${unitRow('netdata','Netdata','性能与历史数据','chart')}${unitRow('cockpit','Cockpit','系统管理套接字','server')}</div><p id="aw-model-note" class="console-note" role="status"></p></article><article class="aw-card st-card service-tail-panel" id="aw-service-tail-panel">
  <div class="remote-panel-heading">${icon('network')}<div><h3>Tailscale 私有网络</h3><p>节点信息与 Tailnet 设备</p></div><span id="aw-service-tail-status" class="aw-pill st-pill">检查中</span></div>
  <div class="tail-facts">
    <div><span>在线设备</span><strong id="aw-service-tail-peers">—</strong></div>
    <div><span>守护进程</span><strong id="aw-service-tail-daemon">—</strong></div>
    <div><span>SSH</span><strong id="aw-service-tail-ssh">—</strong></div>
    <div><span>客户端版本</span><strong id="aw-service-tail-version">—</strong></div>
  </div>
  <div class="tail-address"><span>IPv4 地址</span><div><code id="aw-service-tail-ip">—</code>${copy('ip')}</div></div>
  <div class="tail-address"><span>MagicDNS</span><div><code id="aw-service-tail-dns">—</code></div></div>
  <div class="aw-card-title tail-peer-heading"><h3>Tailnet 设备</h3><span class="aw-subtle">不含本机</span></div>
  <div id="aw-tail-peer-list"><div class="aw-subtle">正在读取设备信息</div></div>
  <div class="remote-footer"><a class="aw-btn st-btn st-btn--secondary" href="https://login.tailscale.com/admin/machines" target="_blank" rel="noopener noreferrer">${svg('network')} 管理设备 ${svg('arrow')}</a><a class="console-link" href="#aw-remote">远程连接 ${svg('arrow')}</a></div>
</article>
<div class="control-tools"><details id="aw-system-access" class="studio-tools studio-access"><summary>系统服务授权</summary><p>已配置的用户服务可直接控制。系统服务默认只读，管理员可以通过 Linux 终端管理。</p><code>sudo systemctl status netdata.service cockpit.socket</code></details><details class="studio-tools"><summary>更多工具</summary><div class="aw-service-list">${service('系统控制台','系统日志 · 账户 · 主机管理',`${cockpit}/`,'server','cockpit','var(--blue)')}${service('文件管理','浏览服务器文件',`${cockpit}/files`,'folder',null,'var(--amber)')}${service('性能监控','全部图表与历史数据',`${netdata}/`,'chart','netdata','var(--violet)')}${service('网页终端','Linux Shell · Codex CLI',`${cockpit}/system/terminal`,'terminal',null,'var(--cyan)')}${service('Tailscale 网络','私有网络设备管理','https://login.tailscale.com/admin/machines','shield','tailscale','var(--blue)')}${service('本地模型 API','查看 OpenAI 兼容模型列表',`${modelApi}/models`,'ai','model','var(--violet)')}${service('Codex Remote SSH','连接远程开发工作区','codex://settings/connections/ssh/add?name=${sshAlias}','code','ssh','var(--cyan)')}${service('远程连接指南','官方 SSH 远程开发文档','https://learn.chatgpt.com/docs/remote-connections','network',null,'var(--blue)')}</div></details></div></div></section>   <section id="aw-remote" class="aw-section remote-workspace" aria-label="远程开发">
    <div class="remote-intro st-card">
      <div class="remote-intro-heading">
        ${icon('network')}
        <div><h2>私有网络</h2><p>从 Tailnet 中的另一台设备访问这台工作站</p></div>
        <span id="aw-tail-status" class="aw-pill st-pill">检查中</span>
      </div>
      <dl class="remote-network-facts">
        <div><dt>主机</dt><dd id="aw-remote-host">—</dd></div>
        <div><dt>在线设备</dt><dd id="aw-peer-count">—</dd></div>
        <div><dt>SSH</dt><dd id="aw-remote-ssh-state">—</dd></div>
      </dl>
      <div class="remote-endpoints">
        <div class="remote-endpoint"><span>Tailscale 地址</span><div><code id="aw-ts-ip">—</code>${copy('ip')}</div></div>
        <div class="remote-endpoint"><span>Node 控制台</span><div><code id="aw-dashboard-url">—</code>${copy('dashboard')}</div></div>
      </div>
    </div>
    <div class="remote-grid">
      <article class="aw-card st-card remote-panel">
        <div class="remote-panel-heading">${icon('terminal')}<div><h3>SSH 远程连接</h3><p>在另一台电脑的终端或 Codex 中连接</p></div></div>
        <div class="remote-field"><span>终端命令</span><div class="remote-copy-line"><code id="aw-remote-ssh">—</code>${copy('ssh')}</div></div>
        <div class="remote-field"><span>SSH 配置</span><div class="st-code remote-code">
          <div class="st-code__head"><span>~/.ssh/config</span>${copy('config','复制配置')}</div>
          <pre id="aw-remote-config">—</pre>
        </div></div>
        <div class="remote-footer"><a class="aw-btn st-btn st-btn--primary aw-primary" href="codex://settings/connections/ssh/add?name=${sshAlias}">${svg('code')} 打开 Codex SSH ${svg('arrow')}</a></div>
      </article>
      <article class="aw-card st-card remote-panel">
        <div class="remote-panel-heading">${icon('ai')}<div><h3>本地模型 API</h3><p>为 Codex 或其他兼容客户端提供推理</p></div><span id="aw-model-status" class="aw-pill st-pill">检查中</span></div>
        <div class="remote-field"><span>远程 API · OpenAI 兼容</span><div class="remote-copy-line"><code id="aw-remote-api">—</code>${copy('remote-api')}</div></div>
        <div class="remote-field"><span>本机 API</span><div class="remote-copy-line"><code id="aw-local-api">—</code>${copy('local-api')}</div></div>
        <div class="remote-field remote-models"><div><span>可用模型</span><small id="aw-model-count">—</small></div><div id="aw-model-list" class="aw-model-list"><span class="aw-subtle">正在检测模型...</span></div></div>
        <div class="remote-footer"><a class="aw-btn st-btn st-btn--secondary" href="#aw-model-settings">${svg('settings')} 模型设置 ${svg('arrow')}</a><a class="console-link" href="#aw-services">服务管理 ↗</a></div>
      </article>
    </div>
   </section>

<section id="aw-strata" aria-label="Strata" hidden>
  <nav id="aw-strata-nav" aria-label="Strata 功能" hidden>
    <div class="st-tabs strata-local-tabs">
      <a id="tab-btn-chat" class="st-tab" data-ai-tab="chat" href="#aw-strata" hidden>${svg('chat')} 聊天</a>
      <a id="tab-btn-about" class="st-tab" data-ai-tab="about" href="#aw-model-settings">${svg('settings')} 模型设置</a>
      <a id="tab-btn-images" class="st-tab" data-ai-tab="images" href="#aw-images" hidden>${svg('image')} 图片生成</a>
      <a id="tab-btn-experts" class="st-tab" data-ai-tab="experts" href="#aw-experts" hidden>${svg('ai')} 专家</a>
    </div>
  </nav>
</section>
   <footer class="aw-foot"><span>Node · ${cfg.platform==='windows'?'Windows':'Linux'} · 本机 & Tailscale 双入口</span><span id="aw-footer-time">等待数据同步</span></footer></main></div><div class="aw-toast" role="status" aria-live="polite"></div>`;
  const $ = id => root.querySelector('#aw-'+id);
  const txt = (id,value) => {const e=$(id);if(e)e.textContent=value;};
  const fmt = (n,suffix='',digits=1) => typeof n==='number'&&Number.isFinite(n)?`${n.toFixed(digits)}${suffix}`:'—';
  const gib = n => fmt(n/1073741824,' GiB',1);
  const pct = n => typeof n==='number'&&Number.isFinite(n)?Math.round(n).toString():'—';
  const clamp = n=>Math.max(0,Math.min(100,Number.isFinite(n)?n:0));
  const rate = n=> {if(typeof n!=='number')return '—';if(n>=1024**2)return fmt(n/1024**2,' MB/s',1);if(n>=1024)return fmt(n/1024,' KB/s',1);return fmt(n,' B/s',0)};
  const bar = (id,n)=>{const el=$(id);if(el)el.style.width=clamp(n)+'%';};
  const status = (id,ok,on='正常',off='未运行')=>{const el=$(id);if(!el)return;el.classList.toggle('ok',ok===true);el.classList.toggle('bad',ok===false);const span=el.querySelector('span');if(span)span.textContent=ok===true?on:ok===false?off:'未知';};
  const pill=(id,mode,label)=>{const el=$(id);if(!el)return;el.classList.toggle('offline',mode==='bad');el.classList.toggle('warning',mode==='warn');el.textContent='';const dot=document.createElement('i');dot.className='aw-dot st-pill__dot';el.append(dot,document.createTextNode(' '+label));};
  const uptime = s => {if(typeof s!=='number')return '—';const m=Math.floor(s/60);return `${Math.floor(m/1440)?Math.floor(m/1440)+'天 ':''}${Math.floor(m%1440/60)}时 ${m%60}分`;};
  const path = (data, x, y, width, height, timeEnd) => { if(!Array.isArray(data)||data.length<2)return '';let result='';data.forEach((row,i)=>{if(!Array.isArray(row)||!Number.isFinite(row[1]))return;const px=x+Math.max(0,Math.min(1,(row[0]-(timeEnd-900))/900))*width;const py=y+(100-clamp(row[1]))/100*height;result+=(result?' L':'M')+px.toFixed(2)+','+py.toFixed(2);});return result; };
  let current=null, history={}, lastUpdate=0, paused=false, loading=false, timer, toastTimer; const series=new Set(['cpu','gpu','ram']);
  function drawCharts(){for(const key of ['cpu','gpu','ram']){const points=history[key]||[];const e=$('chart-'+key);e.setAttribute('d',series.has(key)?path(points,34,10,592,138,lastUpdate):'');const fill=$('chart-fill-'+key);if(fill){const line=e.getAttribute('d');const points=line.match(/-?[0-9.]+/g)||[];fill.setAttribute('d',line&&points.length>=4?line+' L'+points[points.length-2]+',148 L'+points[0]+',148 Z':'');}const spark=$(`${key}-spark`);if(spark){const line=path(points,0,2,115,39,lastUpdate);spark.setAttribute('d',line);const coords=line.match(/-?[0-9.]+/g)||[];const area=$(key+'-spark-area');if(area)area.setAttribute('d',coords.length>=4?line+' L'+coords[coords.length-2]+',44 L'+coords[0]+',44 Z':'');}}}
  function render(d) {
    if(!d||!Number.isFinite(d.updated))throw new Error('无有效数据');current=d;lastUpdate=d.updated;history=d.history||{};const hostInfo=d.host||{}, cpu=d.cpu||{}, ram=d.ram||{}, gpu=(d.gpu||[])[0]||{}, ds=d.disks||[], disk=ds.find(x=>x.system||x.path==='/')||{}, ts=d.tailscale||{}, sys=d.services||{};
    txt('host-name',hostInfo.name||'—');txt('os',hostInfo.os||'Ubuntu');txt('hero-cpu',(hostInfo.cpuModel||'CPU').replace('AMD ','').replace(' 16-Core Processor',''));txt('hero-cores',`${hostInfo.cores||'—'} 核 / ${hostInfo.threads||'—'} 线程`);txt('hero-gpu',(gpu.name||'GPU 未检测到').replace('NVIDIA GeForce ',''));txt('hero-vram',gpu.memoryTotalMiB?`${Math.round(gpu.memoryTotalMiB/1024)} GB 显存`:'显存未知');txt('uptime',uptime(hostInfo.uptime));
    const stale=Date.now()/1000-d.updated>25;pill('online',stale?'warn':'ok',stale?'数据延迟':'系统在线');txt('updated','更新于 '+new Date(d.updated*1000).toLocaleTimeString('zh-CN',{hour12:false}));txt('heading-updated',$('updated').textContent);txt('footer-time',`最后同步 ${new Date(d.updated*1000).toLocaleString('zh-CN',{hour12:false})}`);txt('sample-label',stale?'数据暂未更新':'数据采集 · 主机 + Netdata');
    for(const [key,value] of Object.entries({cpu:cpu.percent,gpu:gpu.utilization,ram:ram.percent,disk:disk.percent})){txt(key+'-val',pct(value));bar(key+'-bar',value);}
    txt('cpu-detail',`${hostInfo.threads||'—'} 线程 · ${fmt(cpu.temp,'°C',0)}`);const coreEl=$('core-grid');coreEl.replaceChildren();const coreVals=Array.isArray(cpu.perCore)?cpu.perCore:[];txt('core-count',`${coreVals.length||hostInfo.threads||'—'} 线程`);coreVals.forEach((value,i)=>{const track=document.createElement('div');track.className='aw-core';track.style.setProperty('--core-load',`${clamp(value)}%`);track.setAttribute('role','img');track.setAttribute('aria-label',`线程 ${i+1}: ${pct(value)}%`);track.title=`CPU ${i}: ${pct(value)}%`;const n=document.createElement('span');n.textContent=String(i+1).padStart(2,'0');const fill=document.createElement('i');fill.style.height=clamp(value)+'%';track.append(fill,n);coreEl.append(track);});txt('gpu-detail',`${fmt(Number.isFinite(gpu.memoryUsedMiB)?gpu.memoryUsedMiB/1024:NaN,' GiB',1)} / ${fmt(gpu.memoryTotalMiB/1024,' GiB',1)} 显存`);txt('ram-detail',`${gib(ram.used)} / ${gib(ram.total)}`);txt('disk-detail',disk.mounted?`${gib(disk.free)} 可用 / ${gib(disk.total)}`:'未挂载');
    txt('gpu-name',gpu.name||'GPU 未检测到');txt('gpu-state',gpu.state?`${gpu.state} 性能状态`:'状态未知');txt('vram-val',gpu.memoryTotalMiB?`${fmt(Number.isFinite(gpu.memoryUsedMiB)?gpu.memoryUsedMiB/1024:NaN,' GiB')} / ${fmt(gpu.memoryTotalMiB/1024,' GiB')}`:'—');bar('vram-bar',gpu.memoryUsedMiB/gpu.memoryTotalMiB*100);txt('gpu-temp',fmt(gpu.temperature,'°C',0));txt('gpu-power',fmt(gpu.power,' W',0));txt('gpu-fan',fmt(gpu.fan,'%',0));txt('gpu-driver',gpu.driver||'—');
    const disksEl=$('disks');disksEl.replaceChildren();for(const item of ds){const row=document.createElement('div');row.className='aw-disk-row';const name=document.createElement('div');const sn=document.createElement('strong');sn.textContent=item.name||item.path;const sub=document.createElement('small');sub.textContent=item.path;name.append(sn,sub);const track=document.createElement('div');track.className='aw-progress';const fill=document.createElement('span');fill.style.width=clamp(item.percent)+'%';fill.style.background=item.percent>85?'var(--red)':item.percent>70?'var(--amber)':'var(--cyan)';track.append(fill);const space=document.createElement('div');space.className='aw-disk-space';const n=document.createElement('strong');n.textContent=item.mounted?gib(item.free)+' 可用':'未挂载';const st=document.createElement('small');st.textContent=item.mounted?`共 ${gib(item.total)} · ${pct(item.percent)}%`:'—';space.append(n,st);row.append(name,track,space);disksEl.append(row);}
    txt('rx',rate(d.network?.rx));txt('tx',rate(d.network?.tx));txt('peer-count',Number.isFinite(ts.onlinePeers)?`${ts.onlinePeers} 台`:'—');txt('ts-ip',ts.ip||'');txt('load',Array.isArray(cpu.load)?cpu.load.map(n=>fmt(n,'',2)).join(' / '):'—');pill('tail-status',ts.online?'ok':'bad',ts.online?'Tailscale 在线':'Tailscale 离线');
    for(const [key,val] of Object.entries({cockpit:sys.cockpit,netdata:sys.netdata,tailscale:sys.tailscale,model:sys.model}))status('status-'+key,val==='active',key==='model'?'在线':'正常',key==='model'?'离线':'未运行');status('status-ssh',ts.ssh===true,'已启用','未启用');
    const coreKeys=['homepage','remote','cockpit','netdata','tailscale'].filter(k=>sys[k]!=='unconfigured');const coreOk=coreKeys.filter(k=>sys[k]==='active').length;const alerts=Array.isArray(d.alerts)?d.alerts:[];pill('health',coreOk<coreKeys.length?'bad':alerts.length?'warn':'ok',`${coreOk}/${coreKeys.length} 核心服务 · ${alerts.length?alerts.length+' 告警':'正常'}`);
    txt('node-health',coreOk+'/'+coreKeys.length+' 核心服务 · '+(alerts.length?alerts.length+' 告警':'全部正常'));
    const alertBox=$('alerts');alertBox.replaceChildren();for(const a of alerts.slice(0,6)){const div=document.createElement('div');div.className='aw-alert';const node=document.createElement('span');node.innerHTML=svg('alert');node.style.width='16px';node.style.height='16px';const t=document.createElement('span');t.textContent=a.name==='system_clock_sync_state'?'系统时间同步警告':`${a.status==='CRITICAL'?'严重':'警告'} · ${a.name||a.chart}`;div.append(node,t);alertBox.append(div);}
    const model=d.model||{}, mids=Array.isArray(model.ids)?model.ids:[];pill('model-status',model.online?'ok':'bad',model.online?'API 在线':'API 未运行');txt('model-count',model.online?`${mids.length} 个模型`:'未启动');const list=$('model-list');list.replaceChildren();if(mids.length){for(const m of mids){const tag=document.createElement('span');tag.className='aw-model-tag';tag.textContent=m;list.append(tag);}}else{const msg=document.createElement('span');msg.className='aw-subtle';msg.textContent=model.online?'服务已启动，目前未返回模型。':'模型 API 未响应。';list.append(msg);}
    drawCharts();updateConsole();acknowledgeSample();
  }
  const serviceState = new Map();
  const operations = new Map();
  let controlTimer, controlBusy = false;
  const labels = {start:'启动', stop:'停止', restart:'重启'};
  const names = {model:'本地模型', metrics:'主机遥测', netdata:'Netdata', cockpit:'Cockpit'};
  function serviceLabel(item) {
    if (item.state === 'active' && item.id === 'model') {
      if (!item.health) return '正在启动推理引擎';
      return item.health.loaded ? '模型就绪' : 'API 在线 · 权重待载入';
    }
    return ({unconfigured:'未配置',active:'运行中',inactive:'已停止',failed:'启动失败',activating:'启动中',deactivating:'正在停止',reloading:'重新加载中'})[item.state] || '状态未知';
  }
  function modelDetail(item) {
    if (item.state === 'failed') return '模型服务启动失败，请检查系统服务或任务计划程序日志。';
    if (item.state === 'active' && !item.health) return '服务已启动，等待 API 响应。';
    if (item.health?.loaded) return '推理 API 已就绪，可以接收请求。';
    if (item.health) return 'API 在线，等待模型载入。';
    if (!item.actions?.length) return '在 Node 配置文件中指定已有的模型服务或任务。';
    return '按需启动模型服务。';
  }
  function paintService(item) {
    const {id, actions:permitted} = item;
    let op = operations.get(id);
    if (op) {
      const ready = op.verb === 'stop' ? item.state === 'inactive' :
        item.state === 'active' && (op.verb !== 'restart' || item.instance !== op.before) &&
        (id !== 'model' || item.health);
      if (ready || (item.state === 'failed' && (item.instance !== op.before || Date.now()-op.time>2000)) || Date.now()-op.time > 240000) {
        operations.delete(id);
        toast(ready ? names[id]+'已'+labels[op.verb] : item.state === 'failed' ? names[id]+'启动失败' : '请检查服务状态');
        op = null;
      }
    }
    const row=root.querySelector('button[data-unit='+id+']')?.closest('.unit-row');if(row)row.dataset.busy=String(!!op);const scopeNote=$('access-'+id);
    if (scopeNote) scopeNote.hidden=permitted.length>0;
    const stateText = op ? ({start:'正在启动',stop:'正在停止',restart:'正在重启'})[op.verb] : serviceLabel(item);
    const tone = item.state === 'failed' ? 'error' : op || item.state === 'activating' || item.state === 'deactivating' || (id === 'model' && item.state === 'active' && !item.health) ? 'busy' : item.state === 'active' ? 'on' : 'off';
    for (const el of root.querySelectorAll('[data-state="'+id+'"]')) {
      el.textContent = stateText; el.parentElement.dataset.tone = tone;
    }
    for (const button of root.querySelectorAll('button[data-unit="'+id+'"]')) {
      const verb = button.dataset.verb;
      button.disabled = !!op || !permitted.includes(verb) || item.state === 'deactivating' ||
        (verb === 'start' && ['active','activating'].includes(item.state)) ||
        (verb !== 'start' && ['inactive','failed'].includes(item.state));
    }
    if (id === 'model') {
      $('model-panel').dataset.tone = tone;
      txt('model-note', op?.verb === 'stop' ? '正在释放模型占用的内存和显存。' : op && !item.health ? '正在等待推理引擎响应…' : modelDetail(item));
    }

  }
  async function syncServices() {
    if (controlBusy) return;
    controlBusy = true;
    try {
      const res = await fetch('/api/workstation/services',{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(6500)});
      if (res.redirected || res.status === 401) { location.reload(); return; }
      if (!res.ok) throw new Error();
      const data = await res.json();
      serviceTotals(data.services);for (const item of data.services) { serviceState.set(item.id,item); paintService(item); }
    } catch {
      for (const button of root.querySelectorAll('[data-verb]')) button.disabled=true;
      for(const id of ['units-active','units-total','units-idle','units-other'])txt(id,'—');for (const state of root.querySelectorAll('[data-state]')) {state.textContent='连接中断';state.parentElement.dataset.tone='error';}
      txt('model-note','暂时无法读取服务状态，连接恢复后会自动更新。');
    } finally {
      controlBusy=false;
      clearTimeout(controlTimer);
      controlTimer=setTimeout(syncServices,operations.size ? 1200 : 5000);
    }
  }
  root.addEventListener('click', async event => {
    const button = event.target.closest('button[data-verb]');
    if (!button || button.disabled) return;
    const id = button.dataset.unit, verb = button.dataset.verb, item = serviceState.get(id);
    if (!item || operations.has(id)) return;
    operations.set(id,{verb,before:item.instance,time:Date.now()}); paintService(item);
    try {
      const res = await fetch('/api/workstation/services',{method:'POST',credentials:'same-origin',
        headers:{'Content-Type':'application/json','X-Workstation-Action':'1'},body:JSON.stringify({service:id,action:verb}),signal:AbortSignal.timeout(10000)});
      if (res.redirected || res.status === 401) { location.reload(); return; }
      if (res.status !== 202) {
        if (res.status === 403 && ['netdata','cockpit'].includes(id)) {
          $('access-'+id).hidden=false;
          $('system-access').open=true;
          throw new Error('此操作需要主机授权，见服务列表下方的说明');
        }
        throw new Error('服务操作未被接受');
      }
      const info=$('access-'+id);
      if(info) info.hidden=true;
    } catch (err) {
      operations.delete(id);
      toast(err.message || '请检查连接');
    }
    clearTimeout(controlTimer); syncServices();
  });

  async function refresh(){if(loading)return;loading=true;const button=$('refresh');button.disabled=true;try{const r=await fetch('/api/telemetry',{cache:'no-store',credentials:'same-origin'});if(r.status===401||r.redirected){location.reload();return;}if(!r.ok)throw new Error('HTTP '+r.status);render(await r.json());pill('live-state',paused?'warn':'ok',paused?'已暂停':'实时同步');}catch(e){pill('live-state','bad','遥测暂不可用');pill('online','warn','连接检查中');txt('sample-label','数据获取失败 · 请刷新');}finally{loading=false;button.disabled=false;}}
  function toast(message){const t=root.querySelector('.aw-toast');t.textContent=message;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2200);}
  async function copyText(s){try{await navigator.clipboard.writeText(s);toast('已复制到剪贴板');}catch{const t=document.createElement('textarea');t.value=s;t.style.position='fixed';t.style.opacity='0';document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();toast(ok?'已复制到剪贴板':'复制失败，请手动选择');}}
  root.addEventListener('click',evt=>{const b=evt.target.closest('[data-copy]');if(b){const ip=current?.tailscale?.ip||'';const val={ip,ssh:sshCommand(ip),config:sshConfig(ip),api:modelApi,'remote-api':remoteApi,'local-api':localApi,dashboard:cfg.publicUrl||location.origin+'/'}[b.dataset.copy];if(val)copyText(val);}const s=evt.target.closest('[data-series]');if(s){const key=s.dataset.series;series.has(key)?series.delete(key):series.add(key);s.setAttribute('aria-pressed',series.has(key));drawCharts();}const link=evt.target.closest('.aw-nav a');if(link){root.querySelectorAll('.aw-nav a').forEach(a=>a.classList.toggle('active',a===link));}});
  $('refresh').addEventListener('click',()=>{refresh();syncServices();});$('toggle-live').addEventListener('click',()=>{paused=!paused;txt('toggle-live',paused?'继续':'暂停');pill('live-state',paused?'warn':'ok',paused?'已暂停':'实时同步');if(!paused)refresh();});
  try{root.dataset.theme=localStorage.getItem('aw-theme')||'dark';}catch{root.dataset.theme='dark';} $('theme').addEventListener('click',()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('aw-theme',root.dataset.theme);}catch{}});
  $('signout').addEventListener('click',async()=>{
    try {
      const result=await fetch('/api/logout',{method:'POST',headers:{'X-Workstation-Action':'1','Content-Type':'application/json'},body:'{}'});
      if(!result.ok)throw new Error();
      location.assign('/');
    }catch{toast('退出失败，请重试');}
  });
  function mountNativeStrata(strataRoot,nodeRoot,initialTab,onNativeTheme,alignHeader){
    let desiredTab=initialTab,nativeReady=false;
    const nativeFetch=(url,options)=>{
      if(!cfg.strataEnabled&&!String(url).startsWith("web/")&&!String(url).startsWith("fonts/")){
        return Promise.resolve(new Response(JSON.stringify({error:{message:"Strata disabled"}}),{status:503}));
      }
      return window.fetch("/api/workstation/strata/ui/"+url,options);
    };
    const fetch=nativeFetch;
// serve/web/i18n.js - the web page's translations.
//
// The English text sits in the code, next to the key:  tr("chat.rewind", "Rewind to here")  and
// tr("chat.hidden", {one: "{n} message hidden", other: "{n} messages hidden"}, {n: 3}).  Static page text is marked
// data-i18n="key" (also data-i18n-title, data-i18n-label, data-i18n-placeholder) and holds its English text in the HTML.
// So the page reads fine with no catalog at all.  Every other language is a catalog, serve/web/locales/<lang>.json
// (a flat {"key": "text"} object; a plural is {"one": "...", "other": "..."}, the CLDR names of the language).
// The form is chosen by vars.n, or by vars.count when {n} is shown formatted ({n: "1,234", count: 1234}).
// serve/test_web_i18n.py keeps the catalogs complete: same keys as the English text in the code, same {placeholders}.
//
// The language is the user's choice (About > Settings), kept in this browser.  Nothing is chosen for them from the
// browser's language: a page that is translated in part would mix two languages.
"use strict";
(function (root) {
  // [code, the language's own name].  A new language is a locales/<code>.json file plus one line here.
  const LANGUAGES = [["en", "English"], ["de", "Deutsch"], ["fr", "Français"], ["es", "Español"], ["ja", "日本語"], ["ko", "한국어"],
                     ["pt", "Português"], ["ru", "Русский"], ["zh", "中文"], ["he", "עברית"]];
  const RTL = ["he"];                                   // the languages written right to left
  let lang = "en", catalog = null, rules = null;

  const fill = (s, vars) => String(s).replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? String(vars[k]) : m));
  function pick(entry, vars) {
    if (entry && typeof entry === "object") {
      const n = vars && vars.count != null ? Number(vars.count) : vars && vars.n != null ? Number(vars.n) : 1;
      let cat = "other";
      try { cat = (rules || new Intl.PluralRules(lang === "en" ? "en" : lang)).select(n); } catch (e) { /* other */ }
      return entry[cat] != null ? entry[cat] : entry.other != null ? entry.other : entry.one;
    }
    return entry;
  }
  // tr(key, english, vars): the catalog's text for the chosen language, else the English text in the code
  function tr(key, english, vars) {
    const own = catalog && Object.prototype.hasOwnProperty.call(catalog, key) ? catalog[key] : undefined;
    const text = pick(own != null ? own : english, vars);
    return fill(text == null ? key : text, vars);
  }

  // marked page text: the English text is read once from the HTML and kept, so switching back restores it
  const ATTRS = [["data-i18n", null], ["data-i18n-title", "title"], ["data-i18n-label", "aria-label"],
                 ["data-i18n-placeholder", "placeholder"]];
  function apply(scope) {
    const doc = scope || strataRoot;
    if (!doc || !doc.querySelectorAll) return;
    for (const [mark, attr] of ATTRS) {
      for (const el of doc.querySelectorAll(`[${mark}]`)) {
        const key = el.getAttribute(mark);
        const slot = "en_" + mark.replace(/[^a-z]/g, "");
        if (el.dataset[slot] === undefined) el.dataset[slot] = attr ? (el.getAttribute(attr) || "") : el.textContent;
        const text = tr(key, el.dataset[slot]);
        if (attr) el.setAttribute(attr, text); else el.textContent = text;
      }
    }
    if (root.document && strataRoot) {
      strataRoot.lang = lang;
      strataRoot.dir = RTL.includes(lang) ? "rtl" : "ltr";      // #6060: Hebrew reads right to left
    }
  }

  const known = (code) => LANGUAGES.some((l) => l[0] === code);
  // load a catalog; English, or a catalog that cannot be read, leaves the English text in the code
  async function setLanguage(code) {
    code = known(code) ? code : "en";
    let next = null;
    if (code !== "en") {
      try {
        const r = await nativeFetch(`web/locales/${code}.json`);
        const j = r.ok ? await r.json() : null;
        if (j && typeof j === "object" && !Array.isArray(j)) next = j;
      } catch (e) { /* the English text stays */ }
      if (!next) code = "en";
    }
    lang = code; catalog = next; rules = null;
    try { rules = new Intl.PluralRules(lang); } catch (e) { /* other */ }
    apply();
    return lang;
  }

  const api = {LANGUAGES, tr, apply, setLanguage, get lang() { return lang; }, fill, pick};
  root.StrataI18n = api;
  root.tr = tr;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);

// serve/web/preview.js - the preview of an ```svg or ```html block in an answer (PR #1628 by thoives).
//
// A block is shown in an <iframe srcdoc> that is cut off from the page:
//   - sandbox="" : an opaque origin, so no access to the page's DOM, storage, cookies or the server; no scripts, no forms,
//     no popups, no navigation of the page, no downloads;
//   - a CSP in the frame's own document: default-src 'none' (no network, no fonts, no frames, no media), styles inline and
//     pictures as data: only, no <base>, no form target;
//   - the page's own header CSP frame-src 'none' (serve/server.py) stops the frame from navigating away to a web page
//     (a link, or <meta refresh>), which no sandbox flag can.
// An svg is shown as an <img> with a data: URL where it parses as XML: an image runs no scripts and loads nothing, and it
// animates in every browser. The user can run ONE html block with scripts, after a warning, never remembered: the frame then
// has sandbox="allow-scripts" (still an opaque origin, still no network), and the CSP allows its inline script.
//
// This file builds strings and frames only; app.js decides when. Nothing in it touches the page's own DOM.
"use strict";
(function (root) {
  // no allow-same-origin: that would give the frame the page's origin and with it the page itself
  const SANDBOX = {static: "", scripts: "allow-scripts"};
  const csp = (scripts) => "default-src 'none'; " + (scripts ? "script-src 'unsafe-inline'; " : "") +
    "style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'";
  const metaCsp = (scripts) => `<meta http-equiv="Content-Security-Policy" content="${csp(scripts)}">`;
  const SVG_NS = "http://www.w3.org/2000/svg";

  // theme = {dark: bool, ink: "#rrggbb"}: the frame carries the page's colours, so it is transparent on the page's surface
  const safeInk = (ink) => (/^[#\w(),.\s%-]{1,40}$/.test(ink || "") ? ink : "CanvasText");
  const themeCss = (theme) => `html{color-scheme:${theme && theme.dark ? "dark" : "light"};color:${safeInk(theme && theme.ink)}}`;
  const frameHead = (css, scripts, theme) => `<!doctype html><html><head>${metaCsp(scripts)}<style>${themeCss(theme)}html,body{background:transparent;margin:0;height:100%}${css}</style></head><body>`;

  // a plain svg as an <img> with a data: URL, or null when it is not well-formed XML (then the inline svg is used)
  function svgImage(s, theme, env = root) {
    try {
      const doc = new env.DOMParser().parseFromString(/^<svg\b[^>]*\sxmlns\s*=/i.test(s) ? s : s.replace(/^<svg\b/i, `<svg xmlns="${SVG_NS}"`), "image/svg+xml");
      const r = doc.documentElement;
      if (doc.querySelector("parsererror") || r.namespaceURI !== SVG_NS || r.localName !== "svg") return null;
      const st = doc.createElementNS(SVG_NS, "style");              // an image has no page around it: give currentColor the page's ink
      st.textContent = `svg{color:${safeInk(theme && theme.ink)}}`;
      r.insertBefore(st, r.firstChild);
      const fill = !r.hasAttribute("width") && !r.hasAttribute("height");
      return `<img alt="" ${fill ? 'style="width:100%;height:100%;object-fit:contain" ' : ""}src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(new env.XMLSerializer().serializeToString(doc))}">`;
    } catch (e) { return null; }
  }

  // the document for a block, or null when the block is not a previewable svg or html (lang is the fence's language)
  function previewDoc(lang, code, scripts, theme, env) {
    let s = String(code).trim();
    if (/^svg\b/i.test(lang) && /^<svg[\s>]/i.test(s)) {
      const img = scripts ? null : svgImage(s, theme, env);
      return frameHead("body{display:flex;align-items:center;justify-content:center}" + (img ? "img" : "svg") + "{max-width:100%;max-height:100%}", scripts, theme) +
             (img || s) + "</body></html>";
    }
    if (/^html?$/i.test(lang) && /^<[/a-z!]/i.test(s)) {
      s = s.replace(/<meta\b[^>]*\bhttp-equiv\s*=\s*["']?\s*refresh\b[^>]*>/gi, "");   // a page that redirects itself would leave the sandbox's document
      // a complete document: our CSP and theme come first, then the page without its doctype (its own html and head tags merge
      // into ours, and its own CSS still wins); nothing of the page can run before the CSP is in force
      if (/^<!doctype\s+html/i.test(s)) return `<!doctype html><html><head>${metaCsp(scripts)}<style>${themeCss(theme)}</style></head>` + s.replace(/^<!doctype[^>]*>/i, "");
      return frameHead("", scripts, theme) + s + "</body></html>";               // a fragment: wrap in a minimal document
    }
    return null;
  }
  const kindOf = (lang) => (/^svg\b/i.test(lang) ? "svg" : "page");
  // cheap: can this block be previewed at all (the same test as previewDoc, without building anything)
  const canPreview = (lang, code) => {
    const s = String(code).trim();
    return (/^svg\b/i.test(lang) && /^<svg[\s>]/i.test(s)) || (/^html?$/i.test(lang) && /^<[/a-z!]/i.test(s));
  };

  // a new frame holding the document (the sandbox attribute only counts when a frame is created, so a frame is never reused)
  function makeFrame(doc, {scripts = false, title = "", lang = ""} = {}, env = root) {
    const f = env.document.createElement("iframe");
    f.setAttribute("sandbox", scripts ? SANDBOX.scripts : SANDBOX.static);
    f.setAttribute("referrerpolicy", "no-referrer");
    f.setAttribute("allow", "");
    f.title = title; f.dataset.lang = lang;
    if (doc) { f.dataset.opened = "1"; if (scripts) f.dataset.scripts = "1"; f.srcdoc = doc; }
    return f;
  }

  const api = {SANDBOX, csp, metaCsp, previewDoc, svgImage, kindOf, canPreview, makeFrame, themeCss};
  root.StrataPreview = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);

// serve/web/math.js - chat math that never changes the source. Engine-independent: a renderer (math-adapter.js) is plugged in.
// Ported from PR #2972 by CC-David-CC. The text of a message stays as the model wrote it (history, copying, the Markdown
// export and the requests all use it); math is only drawn over a placeholder in the page, and a formula that cannot be drawn
// stays as its source text.
"use strict";
(function (root) {
  const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const escaped = (s, i) => { let n = 0; while (i > 0 && s[--i] === "\\") n++; return n % 2 === 1; };

  // split(text) -> [{raw}, {source, display, raw}, {raw, incomplete: true}, ...]
  // \( \) and $x$ are inline, \[ \] and $$ $$ are display. Code (fences, `spans`), Markdown link targets and prices ($5 and
  // $10) are not math. A formula that is still being written (no closing delimiter yet) stays plain text.
  function split(text) {
    const parts = []; let start = 0, i = 0;
    const push = (end, math) => { if (start < i) parts.push({raw: text.slice(start, i)}); parts.push(math); start = i = end; };
    while (i < text.length) {
      // Code takes precedence, including incomplete fences while streaming.
      const fence = (i === 0 || text[i - 1] === "\n") && text.slice(i).match(/^ {0,3}(`{3,}|~{3,})[^\n]*\n/);
      if (fence) {
        const marker = fence[1][0], count = fence[1].length;
        const end = new RegExp("^ {0,3}" + marker + "{" + count + ",}[ \\t]*(?:\\n|$)", "m").exec(text.slice(i + fence[0].length));
        i = end ? i + fence[0].length + end.index + end[0].length : text.length; continue;
      }
      if (text[i] === "`" && !escaped(text, i)) {
        const ticks = text.slice(i).match(/^`+/)[0]; let end = text.indexOf(ticks, i + ticks.length);
        while (end >= 0 && (text[end - 1] === "`" || text[end + ticks.length] === "`")) end = text.indexOf(ticks, end + ticks.length);
        i = end < 0 ? text.length : end + ticks.length; continue;
      }
      if (escaped(text, i)) { i++; continue; }
      // Never inject a math element into a Markdown link's href attribute.
      if (text.startsWith("](http", i)) {
        const end = text.indexOf(")", i + 2);
        i = end < 0 ? text.length : end + 1; continue;
      }
      let open, close, display;
      if (text.startsWith("\\(", i)) { open = "\\("; close = "\\)"; display = false; }
      else if (text.startsWith("\\[", i)) { open = "\\["; close = "\\]"; display = true; }
      else if (text.startsWith("$$", i)) { open = close = "$$"; display = true; }
      else if (text[i] === "$" && !/\s/.test(text[i + 1] || " ") && text[i - 1] !== "$") { open = close = "$"; display = false; }
      if (!open) { i++; continue; }
      let end = text.indexOf(close, i + open.length);
      while (end >= 0 && (escaped(text, end) || (close === "$" && (/\s/.test(text[end - 1]) || /[\d$]/.test(text[end + 1] || ""))))) end = text.indexOf(close, end + close.length);
      const source = end >= 0 ? text.slice(i + open.length, end) : text.slice(i + open.length);
      // Numeric prices are text, even when separated by a second dollar amount.
      if (open === "$" && (/\n/.test(source) || /\$/.test(source) ||
          /^\d[\d,.]*(?:\s*[A-Za-z]|\s*$)/.test(source))) { i++; continue; }
      if (end < 0) { push(text.length, {raw: text.slice(i), incomplete: true}); break; }
      push(end + close.length, {source, display, raw: text.slice(i, end + close.length)});
    }
    if (start < text.length) parts.push({raw: text.slice(start)});
    return parts;
  }

  // markdown(text, format): format() is the page's Markdown, run on the text with every formula swapped for a placeholder
  // word, then each word becomes <span class="chat-math" data-math="..."> holding the escaped source until it is drawn.
  function markdown(text, format) {
    let prefix = "STRATAMATHPLACEHOLDER"; while (text.includes(prefix)) prefix += "X";
    const slots = [];
    const protectedText = split(text).map((p) => {
      if (p.source === undefined && !p.incomplete) return p.raw;
      const key = prefix + slots.length + "END";
      slots.push(p); return key;
    }).join("");
    let html = format(protectedText);
    slots.forEach((p, i) => {
      const body = p.incomplete ? escape(p.raw) : `<span class="chat-math${p.display ? " chat-math--display" : ""}" data-math="${escape(encodeURIComponent(p.source))}" data-display="${p.display ? "1" : "0"}">${escape(p.raw)}</span>`;
      html = html.replaceAll(prefix + i + "END", () => body);
    });
    return html;
  }

  // drawing: one formula at a time (an engine may keep state between formulas), 256 results cached, a 10 s deadline for the
  // engine to start and 15 s for one formula. A formula over 16 KiB is not drawn. The adapter returns an element that is not
  // in the page; the core clones it into the placeholder if that is still on the screen.
  const cache = new Map(), done = new Map();
  let initialization = null, queue = Promise.resolve(), epoch = 0;
  function reset() { cache.clear(); done.clear(); initialization = null; epoch++; }
  const keyOf = (source, display) => JSON.stringify([source, display]);
  async function result(source, display) {
    if (new TextEncoder().encode(source).length > 16384) return {ok: false, reason: "limit"};
    const key = keyOf(source, display);
    if (cache.has(key)) { const hit = cache.get(key); cache.delete(key); cache.set(key, hit); return hit; }
    if (cache.size >= 256) { const old = cache.keys().next().value; cache.delete(old); done.delete(old); }
    const current = epoch; let work;
    const task = queue.then(async () => {
      if (epoch !== current || cache.get(key) !== task) return {ok: false, reason: "unavailable"};
      try {
        const adapter = root.StrataMathAdapter;
        if (!adapter) return {ok: false, reason: "unavailable"};
        initialization ||= Promise.race([adapter.initialize(), new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Math initialization timed out")), 10000))]);
        await initialization;
        const signal = AbortSignal.timeout(15000);
        let onAbort;
        const deadline = new Promise((resolve) => {
          onAbort = () => resolve({ok: false, reason: "limit"});
          signal.addEventListener("abort", onAbort, {once: true});
        });
        work = Promise.resolve(adapter.render(source, {display, signal}));
        try { return await Promise.race([work, deadline]); }
        finally { signal.removeEventListener("abort", onAbort); }
      } catch (_) { return {ok: false, reason: "unavailable"}; }
    });
    // A browser engine may ignore cancellation. Return source at the deadline,
    // but do not overlap conversions that mutate the engine's macro state.
    queue = task.then(() => work, () => work).then(() => undefined, () => undefined);
    cache.set(key, task);
    task.then((r) => { if (cache.get(key) === task) done.set(key, r); });
    return task;
  }

  function place(slot, r, tr) {
    if (r.ok) slot.replaceChildren(r.element.cloneNode(true));
    else { slot.dataset.mathError = r.reason; slot.title = tr ? tr("math.source", "Math source ({reason})", {reason: r.reason}) : "Math source (" + r.reason + ")"; }
  }
  // hydrate(container): draw the placeholders in a container. A formula drawn before is placed at once, so a streaming
  // answer that is rebuilt on every frame does not flicker back to source text.
  function hydrate(container) {
    const generation = container._mathGeneration = (container._mathGeneration || 0) + 1;
    for (const slot of container.querySelectorAll("[data-math]")) {
      const source = decodeURIComponent(slot.dataset.math), display = slot.dataset.display === "1";
      const known = done.get(keyOf(source, display));
      if (known && known.ok) { place(slot, known, root.tr); continue; }
      result(source, display).then((r) => {
        if (generation !== container._mathGeneration || !container.contains(slot)) return;
        place(slot, r, root.tr);
      });
    }
  }
  function script(url) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script"); s.src = url;
      const timer = setTimeout(() => { s.remove(); reject(new Error("Math script timed out")); }, 10000);
      s.onload = () => { clearTimeout(timer); resolve(); };
      s.onerror = () => { clearTimeout(timer); s.remove(); reject(new Error("Math script unavailable")); };
      document.head.append(s);
    });
  }
  const api = {split, markdown, hydrate, reset, script, result};
  root.StrataMath = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);

// serve/web/math-adapter.js - the KaTeX renderer for math.js (PR #2974 by CC-David-CC). KaTeX 0.19.0 is vendored in
// serve/web/vendor/katex (MIT, see PROVENANCE.json there): no network, no CDN. Nothing is loaded until "Render math" is
// switched on and an answer holds a formula.
//
// What a formula may do: nothing but draw. `trust: false` turns off \href, \url, \includegraphics and \htmlClass-style
// commands, so a formula cannot make a link, load a picture or add an attribute; the macros are not shared between
// formulas; \def loops are cut by maxExpand and a huge \rule or \kern by maxSize. KaTeX builds DOM nodes itself (no
// innerHTML), the result is cloned into the page by math.js, and an error returns the source text instead.
"use strict";
(function (root) {
  const OPTIONS = {output: "htmlAndMathml", trust: false, throwOnError: true, strict: "ignore", maxExpand: 1000, maxSize: 20};
  const adapter = {
    OPTIONS,
    async initialize() {
      if (root.katex && document.querySelector("link[data-katex-ready]")) return;
      const css = document.createElement("link"); css.rel = "stylesheet";
      css.href = "/api/workstation/strata/ui/web/vendor/katex/dist/katex.min.css";
      const loaded = new Promise((resolve, reject) => { css.onload = resolve; css.onerror = reject; });
      document.head.append(css);
      await Promise.all([loaded, root.katex ? Promise.resolve() : root.StrataMath.script("/api/workstation/strata/ui/web/vendor/katex/dist/katex.min.js")]);
      css.dataset.katexReady = "1";
    },
    async render(source, {display, signal}) {
      if (signal.aborted) return {ok: false, reason: "unavailable"};
      const element = document.createElement("span");
      try {
        root.katex.render(source, element, {...OPTIONS, displayMode: display, macros: {}});
        return {ok: true, element: element.firstElementChild};
      } catch (_) { return {ok: false, reason: "invalid"}; }
    },
  };
  root.StrataMathAdapter = adapter;
  if (typeof module !== "undefined" && module.exports) module.exports = adapter;
})(typeof globalThis !== "undefined" ? globalThis : this);

// serve/web/history.js - what the chat history does to a list of messages. Pure functions: no page, no storage, no clock of
// their own, so they can be tested alone (serve/test_web_history.js). app.js draws the controls and keeps the state.
//
// One design for five proposals (see docs/DETAILS.md, "The web page"):
//   #2615 (uppet)         edit your question, correct an answer, regenerate, go back, undo
//   #1787 (Scotty-Hudson)  saved chats in a list, kept in this browser (IndexedDB), renamed, deleted, searched
//   #3823 (xvcezrqpbxtpzblrt) "Rewind to here" asks: edit and send again HERE, or BRANCH into a new chat
//   #3550 / #4004           the header's Load / Unload; sending while an answer is being written (app.js)
// A message list is an array of {role, text, time, images, files, reasoning, tools, meta, ...}; an attachment that was read
// in this page has its contents (image url, file text), one that came back from the browser's store has its name only.
"use strict";
(function (root) {
  const TITLE_MAX = 60;

  const newChatId = (now, rnd) => `c${now.toString(36)}${Math.floor(rnd * 1e6).toString(36)}`;
  function newChat(now = Date.now(), rnd = Math.random()) {
    return {id: newChatId(now, rnd), title: "", time: now, messages: []};
  }
  // the name in the list: what the user called it, else the first line of their first question, else the caller's word for "new"
  function chatTitle(c, untitled = "New chat") {
    if (c.title) return c.title;
    const first = (c.messages.find((m) => m.role === "user") || {}).text || "";
    return first.split("\n")[0].trim().slice(0, TITLE_MAX) || untitled;
  }

  // pictures and files are kept as their names only: a data URL would fill the browser's storage
  // a picture keeps its small preview (thumb) when it has one; records saved before that still clean to names alone
  // (#5998 review) only a preview this page makes is kept: a JPEG data URL of at most THUMB_MAX_CHARS, so a stored chat stays small
  const THUMB_SIDE = 480, THUMB_QUALITY = 0.72, THUMB_MAX_CHARS = 200000, THUMB_WAIT_MS = 5000;
  const validThumb = (t) => typeof t === "string" && t.length <= THUMB_MAX_CHARS && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(t);
  const cleanMessages = (list) => list.map((m) => ({...m, images: (m.images || []).map((i) => (validThumb(i.thumb) ? {name: i.name, thumb: i.thumb} : {name: i.name})),
                                                    files: (m.files || []).map((f) => ({name: f.name}))}));
  // The preview of a picture (long side THUMB_SIDE px, JPEG): null when the browser cannot decode or draw it, when the canvas has no
  // 2D context, when export throws or is blocked, when the result is too big, or after THUMB_WAIT_MS. It never rejects, and nothing
  // waits for it: the attachment with its original goes in at once and gets the preview when it comes. `deps` are the page's
  // Image and canvas (makeImage(), makeCanvas()), so the rule runs in Node too.
  function makeThumb(dataUrl, deps, waitMs = THUMB_WAIT_MS) {
    return new Promise((resolve) => {
      let settled = false;
      const done = (v) => { if (!settled) { settled = true; clearTimeout(timer); resolve(v); } };
      const timer = setTimeout(() => done(null), waitMs);
      try {
        const im = deps.makeImage();
        im.onerror = () => done(null);
        im.onload = () => {
          try {
            const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
            if (!(w > 0 && h > 0)) return done(null);
            const s = Math.min(1, THUMB_SIDE / Math.max(w, h));
            const c = deps.makeCanvas();
            c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
            const ctx = c.getContext("2d");
            if (!ctx) return done(null);
            ctx.drawImage(im, 0, 0, c.width, c.height);
            const out = c.toDataURL("image/jpeg", THUMB_QUALITY);
            done(validThumb(out) ? out : null);
          } catch (e) { done(null); }
        };
        im.src = dataUrl;
      } catch (e) { done(null); }
    });
  }
  const cleanChat = (c) => ({...c, messages: cleanMessages(c.messages)});

  // "today" | "yesterday" | "week" | "month" | "older", by calendar days back from now
  function groupKey(t, now = Date.now()) {
    const days = Math.floor((now - t) / 86400000);
    if (!days) return "today";
    if (days === 1) return "yesterday";
    if (days <= 7) return "week";
    if (days <= 30) return "month";
    return "older";
  }
  // the list for a search box: titles and message text, newest first
  function filterChats(chats, query, untitled) {
    const q = String(query || "").trim().toLowerCase();
    return chats.filter((c) => !q || chatTitle(c, untitled).toLowerCase().includes(q) ||
                               c.messages.some((m) => (m.text || "").toLowerCase().includes(q)))
                .sort((a, b) => b.time - a.time);
  }

  // Can a user turn be sent again as it was? A picture or file that came back from the browser's store has only its name.
  const lostAttachments = (m) => ((m.images || []).filter((x) => !x.url).length + (m.files || []).filter((x) => typeof x.text !== "string").length);
  // what goes back into the message box when a user turn is edited: its text and the attachments that still have contents
  function draftOf(m) {
    return {text: m.text || "",
            images: (m.images || []).filter((x) => x.url).map((x) => ({kind: "image", name: x.name, url: x.url})),
            files: (m.files || []).filter((x) => typeof x.text === "string").map((x) => ({kind: "file", name: x.name, text: x.text})),
            lost: lostAttachments(m)};
  }

  // "Rewind to here" on message i. A user turn goes back into the box and leaves the list; an answer stays and the list ends
  // with it. {keep, draft, hidden}: the messages that stay, the draft for the box (null for an answer), how many are hidden.
  function rewind(messages, i) {
    const m = messages[i];
    if (!m) return null;
    if (m.role === "user") return {keep: messages.slice(0, i), draft: draftOf(m), hidden: messages.length - i};
    return {keep: messages.slice(0, i + 1), draft: null, hidden: messages.length - i - 1};
  }
  // Regenerate the answer at i (or the last user turn): the list up to and including the user turn before it
  function regenerate(messages, i) {
    let u = i;
    while (u >= 0 && messages[u] && messages[u].role !== "user") u--;
    if (u < 0 || !messages[u]) return null;
    return {keep: messages.slice(0, u + 1), hidden: messages.length - u - 1};
  }
  // Edit the answer at i: its text replaced, its thinking, tool calls, error and stats dropped, everything after it hidden
  function editAnswer(messages, i, text, meta = "Edited") {
    const m = messages[i];
    if (!m || m.role !== "assistant") return null;
    return {keep: [...messages.slice(0, i), {role: "assistant", text, time: m.time, meta}], hidden: messages.length - i - 1};
  }
  // A branch: a new chat that starts with a copy of the first `end` messages. The original is not touched. The title says
  // where it came from and stays: the first question does not rename it (the first-message case of #3823).
  function branch(chat, messages, end, title, now = Date.now(), rnd = Math.random()) {
    const copy = JSON.parse(JSON.stringify(messages.slice(0, end)));
    return {...newChat(now, rnd), title, parent: {id: chat.id, title: chatTitle(chat)}, messages: copy};
  }

  // Bring a saved chat back (the other half of the composer's "Save this chat as Markdown"): the export's
  // `## You` / `## <model>` headings become messages (app.js, the export button - one heading per turn).
  //
  // Two things in a saved file look like a turn and are not:
  //   - a heading inside a fenced block is code (C's `##` token paste, a quoted outline in a sample);
  //   - a heading the text itself carries, like the `## Summary` most answers start a section with, is a section of
  //     that turn. So the answer's heading is the name the file repeats (the model name, written on every answer and
  //     on nothing else); a `## ` line that is neither `You` nor that name stays in the text.
  // If the name ties with headings inside a question (a one-question file), the careful reading finds no answer at all;
  // then the file is read the simple way, every `## ` line a turn, which is no worse than before. Residual shape,
  // stated plainly: a question that itself starts a line with `## You` is still read as a new turn - the export
  // writes no marker that tells the two apart.
  //
  // Thinking and tool calls were exported as <details> blocks, which carry nothing the store keeps (it keeps
  // attachments' names only), so they are dropped - but only the export's own two kinds, named in their <summary>.
  // A message may hold a <details> of its own (an HTML sample in a fence, an answer explaining the tag) and that is
  // content, not a trace. No timestamps in the file: the whole chat takes the time it came back. Returns the chat, or
  // null when the file holds no turns.
  const headingOf = (line) => { const h = line.match(/^## (.+)$/); return h ? h[1].trim() : null; };
  // the two blocks the export writes for itself (app.js, "Save this chat as Markdown")
  const EXPORTED_BLOCK = /^<details>\s*<summary>(?:Thinking|Tool\b[^<]*)<\/summary>/;
  // drop those blocks and keep every other line; `open` counts the block's own <details> still open, so a block that
  // holds a nested one is dropped whole and a line that merely mentions the tag does not close it early
  function dropExportedBlocks(text) {
    const kept = [];
    let open = 0;
    for (const line of String(text || "").split("\n")) {
      const t = line.trim();
      if (open) {
        if (t.startsWith("<details")) open += 1;
        if (t.startsWith("</details>") && --open <= 0) open = 0;
        continue;
      }
      if (EXPORTED_BLOCK.test(t)) { open = t.includes("</details>") ? 0 : 1; continue; }
      kept.push(line);
    }
    return kept.join("\n");
  }
  const fenceOf = (line) => { const f = line.match(/^ {0,3}(`{3,}|~{3,})/); return f ? f[1] : null; };
  const closesFence = (line, open) => {
    const m = line.match(/^ {0,3}(`{3,}|~{3,})[ \t]*$/);
    return !!m && m[1][0] === open[0] && m[1].length >= open.length;
  };
  function parseChatMarkdown(text, now = Date.now(), rnd = Math.random()) {
    const lines = String(text || "").split("\n");
    // the name on the answers: the heading the file repeats most (a tie keeps the one that comes first)
    const counts = new Map();
    let open = null;
    for (const line of lines) {
      const f = fenceOf(line);
      if (open) { if (f && closesFence(line, open)) open = null; continue; }
      if (f) { open = f; continue; }
      const name = headingOf(line);
      if (name && name !== "You") counts.set(name, (counts.get(name) || 0) + 1);
    }
    let model = null, most = 0;
    for (const [name, n] of counts) if (n > most) { model = name; most = n; }

    const read = (isTurnHeading) => {
      const messages = [];
      let role = null, body = [], fence = null;
      const flush = () => {
        const t = dropExportedBlocks(body.join("\n")).trim();
        if (role && t) messages.push({role, text: t, time: now});
        body = [];
      };
      for (const line of lines) {
        const f = fenceOf(line);
        if (fence) { body.push(line); if (f && closesFence(line, fence)) fence = null; continue; }
        if (f) { fence = f; body.push(line); continue; }
        const name = headingOf(line);
        if (name && isTurnHeading(name)) { flush(); role = name === "You" ? "user" : "assistant"; continue; }
        body.push(line);
      }
      flush();
      return messages;
    };

    const named = read((name) => name === "You" || (model !== null && name === model));
    const whole = named.some((m) => m.role === "assistant") && named.some((m) => m.role === "user");
    const messages = whole ? named : read(() => true);
    if (!messages.length) return null;
    return {...newChat(now, rnd), messages};
  }

  // #5508: Stop stays a plain stop. A reply Stop left with thinking and no answer can be finished on request: the last reply of the
  // chat, stopped by the person (not cut by an interjection), no error, no tool calls, not finished this way already, and nothing running.
  const FINISH_CHARS = 6000;
  function canFinishFromThinking(messages, m, busy = false) {
    return !busy && !!m && m.role === "assistant" && !!m.stopped && !m.interrupted && !m.error && !m.fromThinking && !!m.reasoning &&
      !String(m.text || "").trim() && !(m.tools || []).length && messages[messages.length - 1] === m;
  }
  // The one user turn the finishing request adds after the history: what was worked out (its last FINISH_CHARS characters) and the
  // request for the answer alone. It goes with thinking off, so the model reads its answer off this instead of thinking again.
  function finishTurn(reasoning, max = FINISH_CHARS) {
    const text = String(reasoning || "");
    const worked = text.length > max ? `…${text.slice(-max)}` : text;
    return {role: "user", content: "Your reasoning was cut off before you answered. This is what you worked out so far:\n\n" +
      `${worked}\n\nAnswer my last question now, briefly, from this. Do not reason again.`};
  }

  const api = {TITLE_MAX, newChat, chatTitle, cleanMessages, cleanChat, groupKey, filterChats, lostAttachments, draftOf, rewind,
               regenerate, editAnswer, branch, THUMB_MAX_CHARS, validThumb, makeThumb, parseChatMarkdown, FINISH_CHARS, canFinishFromThinking, finishTurn};
  root.StrataHistory = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);

// serve/web/chatstore.js - the saved chats, kept in this browser (IndexedDB, database "strata", store "chats", one record per
// chat). Ported from PR #1787 by Scotty-Hudson. A chat can be several megabytes and localStorage holds about 5 MB for the whole
// page, so the chats live here and only small keys (which chat is open, the settings) stay in localStorage. Nothing goes to the
// server: the server has no endpoint for chats and never sees a title.
//
// Where the browser will not keep it (a private window, a blocked or full store) the list lives in memory for the visit, and
// onProblem(kind) tells the page once: "memory" (no store), "quota" (full), "failed" (a write the browser refused).
"use strict";
(function (root) {
  function createChatStore({indexedDB: idb = root.indexedDB, onProblem = () => {}} = {}) {
    let db = null, told = false;
    const problem = (kind) => { if (!told) { told = true; onProblem(kind); } };

    function open() {
      return new Promise((resolve) => {
        let r;
        try { r = idb.open("strata", 1); } catch (e) { resolve(null); return; }       // private mode: memory only
        r.onupgradeneeded = () => {
          const d = r.result;
          if (!d.objectStoreNames.contains("chats")) d.createObjectStore("chats", {keyPath: "id"});
        };
        // a database already at version 1 does not run onupgradeneeded, so the store may not be there
        r.onsuccess = () => resolve(r.result.objectStoreNames.contains("chats") ? r.result : null);
        r.onerror = () => resolve(null);
        r.onblocked = () => resolve(null);          // another tab holds an older version of the database
      });
    }
    // true when the store is there; false: memory only (and the page has been told)
    async function start() {
      db = await open();
      if (!db) problem("memory");
      return !!db;
    }
    function all() {
      return new Promise((resolve) => {
        if (!db) { resolve([]); return; }
        // the result is on the request, not on the store: reading it at oncomplete gives nothing
        const req = db.transaction("chats", "readonly").objectStore("chats").getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
        req.transaction.onabort = () => resolve([]);        // an aborted read fires abort, not error: do not hang
      });
    }
    // a request that fails because the storage is full aborts the transaction, so it fires abort rather than error
    function watch(t) {
      const warn = () => problem(t.error && t.error.name === "QuotaExceededError" ? "quota" : "failed");
      t.onerror = warn; t.onabort = warn;
    }
    function put(chat) {                                  // one record per chat: not the whole list for one message
      if (!db) return;
      const t = db.transaction("chats", "readwrite");
      t.objectStore("chats").put(chat);
      watch(t);
    }
    function remove(id) {
      if (!db) return;
      const t = db.transaction("chats", "readwrite");
      t.objectStore("chats").delete(id);
      watch(t);
    }
    return {start, all, put, remove, get usable() { return !!db; }};
  }
  const api = {createChatStore};
  root.StrataChatStore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);

// serve/web/ime.js - the Enter that commits an IME conversion (Japanese, Chinese, Korean) belongs to the IME, not to the page (#5071).
// The same rule as the app's composer (app/host/src/lib/ime-enter.ts; app/host/tests/ime-fields.test.mjs checks that the two agree).
//
// The browsers disagree on the order of the events when Enter commits a conversion:
//   Chrome, Edge, Firefox:  keydown(Enter, keyCode 229, isComposing true)  ->  compositionend
//   Safari:                 compositionend  ->  keydown(Enter, keyCode 229, isComposing false)
//   WebKitGTK (IBus):       compositionend  ->  keydown(Enter, keyCode 13, isComposing false)
// So: a key that says it is composing, or has keyCode 229, is the IME's; so is the first Enter right after a compositionend (same
// tick, 50 ms). The flag is used up by the next key and expires on its own, so a second Enter always does its job.
//
//   const imeKey = StrataIme.watch(field);
//   field.addEventListener("keydown", (e) => { if (imeKey(e)) return; ... });
"use strict";
(function (root) {
  const WINDOW_MS = 50;

  function createGuard(windowMs = WINDOW_MS) {
    let armedAt = null;
    return {
      compositionStart() { armedAt = null; },
      compositionEnd(now) { armedAt = now; },
      keyDown(e, now) {
        const armed = armedAt;
        armedAt = null;                       // the next key of any kind uses the flag up
        if (e.isComposing || e.keyCode === 229) return true;
        return armed !== null && e.key === "Enter" && now - armed >= 0 && now - armed <= windowMs;
      },
      reset() { armedAt = null; },
    };
  }

  // the field's composition events feed one guard; the returned function says whether a keydown on the field is the IME's
  function watch(field, windowMs = WINDOW_MS) {
    const guard = createGuard(windowMs);
    field.addEventListener("compositionstart", () => guard.compositionStart());
    field.addEventListener("compositionend", (e) => guard.compositionEnd(e.timeStamp));
    field.addEventListener("blur", () => guard.reset());       // a conversion cut short by a click never sends a compositionend
    return (e) => guard.keyDown(e, e.timeStamp);
  }

  const api = {WINDOW_MS, createGuard, watch};
  root.StrataIme = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);

// serve/web/experts.js - the Experts view (#5723): the rank the adaptive expert cache learned for every (layer, expert) pair, from the
// profile the engine saves when its config has "expert_profile_save" (GET api/expert-heat, serve/expert_heat.py). The tab shows only
// then. Rows are layers, columns experts; darker means a higher rank (used more). The file holds ranks only, so the view claims nothing
// about which experts are in VRAM right now. It asks again every 30 s while the tab is open and the page is visible, and the server
// reads the file only when it changed. English only, like Monitor.
"use strict";
(function (root) {
  const POLL_MS = 30000, ROW_PX = 8;
  let deps = {headers: () => ({})}, timer = null, heat = null, view = null;

  function init(d) { deps = {...deps, ...d}; }
  async function fetchHeat() {
    const r = await fetch("api/expert-heat", {headers: deps.headers()});
    if (r.status === 404) return null;
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  }
  // whether the tab has anything to show: the model saves its expert profile
  async function probe() {
    try { const h = await fetchHeat(); return !!(h && h.configured); } catch (e) { return false; }
  }
  // 1.0 for the first ranked pair down to 0.08 for the last; 0 for a pair the file does not rank
  function shade(rank, ranked) {
    if (!(rank >= 0) || !(ranked > 0)) return 0;
    return 1 - 0.92 * (ranked > 1 ? rank / (ranked - 1) : 0);
  }
  // the (layer, expert) under a point of a grid w x h drawn for layers x experts
  function cellAt(x, y, w, h, layers, experts) {
    if (x < 0 || y < 0 || x >= w || y >= h) return null;
    return {layer: Math.min(layers - 1, Math.floor(y / (h / layers))), expert: Math.min(experts - 1, Math.floor(x / (w / experts)))};
  }
  function savedLine(h, timeStr) {
    const every = h.every_min;
    if (h.saved_at == null) return every > 0 ? `It saves every ${every} minutes and when it stops.` : "";
    const at = timeStr(h.saved_at * 1000);
    return every > 0 ? `Saved by the engine at ${at}. It saves every ${every} minutes and when it stops.` : `Saved by the engine at ${at}.`;
  }
  function tipFor(h, cell) {
    if (!cell) return "";
    const r = h.rank[cell.layer * h.experts + cell.expert];
    return r >= 0 ? `Layer ${cell.layer}, expert ${cell.expert}: rank ${r + 1} of ${h.ranked}` : "";
  }

  function draw() {
    const canvas = view && view.querySelector("#experts-grid");
    if (!canvas || !heat || !heat.rank) { if (canvas) canvas.hidden = true; return; }
    canvas.hidden = false;
    const w = Math.max(200, canvas.parentElement.clientWidth), h = heat.layers * ROW_PX, dpr = root.devicePixelRatio || 1;
    canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const color = getComputedStyle(strataRoot).getPropertyValue("--st-accent").trim() || "#4f6bed";
    const cw = w / heat.experts, ch = h / heat.layers;
    ctx.fillStyle = color;
    for (let l = 0; l < heat.layers; l++) {
      for (let e = 0; e < heat.experts; e++) {
        const a = shade(heat.rank[l * heat.experts + e], heat.ranked);
        if (!a) continue;
        ctx.globalAlpha = a;
        ctx.fillRect(e * cw, l * ch, Math.max(1, cw), Math.max(1, ch - 1));
      }
    }
    ctx.globalAlpha = 1;
  }
  function render() {
    if (!view) return;
    view.querySelector("#experts-saved").textContent = heat ? savedLine(heat, deps.timeStr || ((t) => new Date(t).toLocaleTimeString())) : "";
    view.querySelector("#experts-error").textContent = heat && heat.error ? heat.error : "";
    draw();
  }
  async function refresh() {
    try { heat = await fetchHeat(); } catch (e) { heat = {error: String(e.message || e)}; }
    render();
  }
  function start(el) {
    view = el;
    if (!view.dataset.wired) {
      view.dataset.wired = "1";
      const canvas = view.querySelector("#experts-grid"), tip = view.querySelector("#experts-tip");
      canvas.addEventListener("mousemove", (ev) => {
        if (!heat || !heat.rank) return;
        const box = canvas.getBoundingClientRect();
        tip.textContent = tipFor(heat, cellAt(ev.clientX - box.left, ev.clientY - box.top, box.width, box.height, heat.layers, heat.experts));
      });
      canvas.addEventListener("mouseleave", () => { tip.textContent = ""; });
      root.addEventListener("resize", () => { if (timer) draw(); });
    }
    stop();
    refresh();
    timer = setInterval(() => { if (!document.hidden) refresh(); }, POLL_MS);
  }
  function stop() { if (timer) clearInterval(timer); timer = null; }

  const api = {init, probe, start, stop, shade, cellAt, savedLine, tipFor, POLL_MS};
  root.StrataExperts = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);

// serve/web/chats-ui.js - the chat history on the page: the saved-chats list, and edit / regenerate / go back / branch / undo.
// One design for the proposals in PRs #1787 (list), #2615 (edit, regenerate, undo) and issue #3823 (rewind asks: here or a branch);
// the pure part is serve/web/history.js, the browser store is serve/web/chatstore.js.
//
// Both are opt-in (Chat settings > Chats) and off by default: off, the page keeps the one chat it always had, with "New chat"
// clearing it (and an Undo). Nothing here goes to the server.
//
// This file is loaded before app.js and uses its globals when its functions run: $, esc, icon, node, toast, store, settings,
// messages, attachments, busy, pending, setBusy, renderChat, renderAttachments, autosize, generateReply, releasePending.
// app.js calls initChats() once, from start().
"use strict";

const H = StrataHistory;
const untitled = () => tr("chat.untitled", "New chat");
const node = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

// ------------------------------------------------------------------ state
let listOn = false;                  // the saved-chats list is on
let chats = [], chat = null, chatId = "";
let sidebarQuery = "", sidebarOpen = true;
let undoState = null;                // one change, in memory until a new question, another chat or a reload
let panel = null;                    // the open "Rewind to here" panel or answer editor: {kind, index, el}
const chatStore = StrataChatStore.createChatStore({
  onProblem(kind) {
    toast("warn", tr("store.title", "Chat list not saved"), kind === "memory"
      ? tr("store.memory", "This browser will not keep the chat list. It stays in memory until you close the page.")
      : kind === "quota" ? tr("store.quota", "This browser cannot keep more. The chats on the screen are still there.")
      : tr("store.failed", "The chat list could not be saved. The chats on the screen are still there."), 6000);
  },
});

// the open chat's messages are the page's `messages`; with the list on they are also the chat's, the same array
function setMessages(next) {
  messages = next;
  if (chat) chat.messages = next;
}
function saveChat() {
  if (!listOn) { store.set("chat", H.cleanMessages(messages)); return; }   // off: one chat, as before
  chat.time = Date.now();
  chatStore.put(H.cleanChat(chat));
  renderSidebar();
}
function stillWriting() { toast("warn", tr("busy.stillWriting", "Still writing"), tr("busy.stopFirst", "Stop the answer first.")); }

// ------------------------------------------------------------------ the saved-chats list (#1787)
// Turning the list on: the chat on the screen becomes the first record. Only when the switch is flipped in this visit: on a page
// load the list is the list, so a fresh chat stays empty and the single chat of before ("strata.chat") is read once, when the
// store is empty.
async function openChats(fromScreen) {
  await chatStore.start();
  chats = await chatStore.all();
  if (!chats.length) {
    const old = fromScreen ? messages : store.get("chat", []);
    if (old.length) {
      const c = {...H.newChat(), messages: old, time: old[old.length - 1].time || Date.now()};
      chats = [c];
      chatStore.put(H.cleanChat(c));                    // the migrated chat is a record like the others
    }
  }
  chat = chats.find((c) => c.id === store.get("chatId", "")) || chats[0] || H.newChat();
  if (!chats.includes(chat)) chats.push(chat);
  chatId = chat.id;
  setMessages(chat.messages);
}
async function setChatList(on, fromScreen) {
  listOn = on;
  $("sidebar").hidden = !on;
  $("new-btn").hidden = on;                              // the list has its own New chat
  if (!on) {                                             // off writes the single chat, so a reload shows the chat you were in
    if (chat) messages = chat.messages;
    chat = null;
    store.set("chat", H.cleanMessages(messages));
    renderChat();
    return;
  }
  await openChats(fromScreen);
  renderChat();
}

function groupName(key) {
  return {today: tr("group.today", "Today"), yesterday: tr("group.yesterday", "Yesterday"), week: tr("group.week", "Previous 7 days"),
          month: tr("group.month", "Previous 30 days"), older: tr("group.older", "Older")}[key];
}
function chatItem(c) {
  const t = H.chatTitle(c, untitled());
  const row = node("div", `chat-item${c.id === chatId ? " on" : ""}`);
  row.dataset.id = c.id;
  row.innerHTML = `<button class="chat-item__title" data-open-chat title="${esc(t)}">${esc(t)}</button>` +
    `<span class="chat-item__actions">` +
    `<button class="st-btn st-btn--icon" data-rename aria-label="${esc(tr("sidebar.rename", "Rename this chat"))}" title="${esc(tr("sidebar.renameShort", "Rename"))}">${icon("edit")}</button>` +
    `<button class="st-btn st-btn--icon" data-delete aria-label="${esc(tr("sidebar.delete", "Delete this chat"))}" title="${esc(tr("sidebar.deleteShort", "Delete"))}">${icon("trash")}</button>` +
    `</span>`;
  return row;
}
function renderSidebar() {
  if (!listOn) return;
  // the search reads every chat's message text, so the whole store is in memory after the first load
  const list = H.filterChats(chats, sidebarQuery, untitled());
  const box = $("sidebar-list");
  box.innerHTML = "";
  if (!list.length) {
    box.appendChild(node("p", "muted small sidebar-empty", sidebarQuery.trim() ? tr("sidebar.noMatch", "No chat matches") : tr("sidebar.none", "No chats yet")));
  } else {
    let group = "";
    for (const c of list) {
      const g = H.groupKey(c.time);
      if (g !== group) { group = g; box.appendChild(node("p", "sidebar-group", groupName(g))); }
      box.appendChild(chatItem(c));
    }
  }
  $("sidebar-foot").textContent = tr("sidebar.foot", {one: "{n} chat · kept in this browser", other: "{n} chats · kept in this browser"}, {n: chats.length});
}

function showChat(c) {
  clearUndo();
  chat = c; chatId = c.id; messages = c.messages;
  store.set("chatId", chatId);
  chatStore.put(H.cleanChat(chat));       // renderChat renders the list, so the write here does not render it again
  renderChat();
}
function openChat(id) {
  if (busy) { stillWriting(); return; }
  const c = chats.find((x) => x.id === id);
  if (!c || c === chat) return;
  releasePending();
  closePanel();
  showChat(c);
}
function startChat() {
  if (busy) { stillWriting(); return; }
  if (!messages.length && !chat.parent) { $("input").focus(); return; }          // already a fresh chat
  releasePending();
  closePanel();
  const prev = chatId, c = H.newChat();
  chats.push(c);
  showChat(c);
  $("input").focus();
  toast("info", tr("chat.newToast", "New chat"), tr("chat.newToastText", "The one you were in is in the list on the left."), 6000,
        {label: tr("undo", "Undo"), run: () => openChat(prev)});
}
// bring a saved chat back: a file the composer's save wrote (or any .md in that shape) becomes a chat in the list
function importChats(files) {
  for (const file of files || []) {
    if (busy) { stillWriting(); return; }
    file.text().then((text) => {
      const c = H.parseChatMarkdown(text);
      if (!c) { toast("warn", tr("sidebar.importFailed", "Nothing to bring back"), tr("sidebar.importFailedText", "This file has no chat turns in it. Choose a file saved with “Save this chat as Markdown”."), 6000); return; }
      c.title = file.name.replace(/\.(md|markdown|txt)$/i, "");
      chats.push(c);
      showChat(c);
      toast("info", tr("sidebar.imported", "Chat brought back"), file.name, 6000);
    }, () => toast("warn", tr("sidebar.importFailed", "Nothing to bring back"), file.name, 6000));
  }
}
function deleteChat(c) {
  if (busy && c.id === chatId) { stillWriting(); return; }
  const i = chats.indexOf(c), wasOpen = c.id === chatId;
  if (i < 0) return;                                // the list only ever passes a chat it holds
  chats.splice(i, 1);
  chatStore.remove(c.id);                           // the record; the Undo puts it back
  if (wasOpen) {
    releasePending();
    closePanel();
    const next = chats[0] || H.newChat();
    if (!chats.includes(next)) chats.push(next);
    showChat(next);
  } else renderSidebar();
  toast("info", tr("chat.deleted", "Chat deleted"), H.chatTitle(c, untitled()), 6000, {label: tr("undo", "Undo"), run: () => {
    if (chats.includes(c)) return;                  // already put back
    chats.splice(Math.min(i, chats.length), 0, c);  // the display is sorted by time, so only the index matters
    if (wasOpen) showChat(c); else { chatStore.put(H.cleanChat(c)); renderSidebar(); }
  }});
}
// rename: the row turns into a field; Enter or a click outside keeps the name, Escape gives it up
function renameChat(row, c) {
  const title = row.querySelector(".chat-item__title");
  const input = node("input", "st-input chat-item__input");
  input.value = H.chatTitle(c, untitled());
  input.setAttribute("aria-label", tr("sidebar.nameFor", "Name for this chat"));
  title.replaceWith(input);
  input.focus(); input.select();
  let done = false;
  const finish = (keep) => {
    if (done) return;
    done = true;
    if (keep) { c.title = input.value.trim(); chatStore.put(H.cleanChat(c)); }
    renderSidebar();
  };
  const imeKey = StrataIme.watch(input);              // Enter and Escape inside an IME conversion are the IME's (#5071)
  input.addEventListener("keydown", (e) => {
    if (imeKey(e)) return;
    if (e.key === "Enter") { e.preventDefault(); finish(true); }
    else if (e.key === "Escape") { e.preventDefault(); finish(false); }
  });
  input.addEventListener("blur", () => finish(true));
}
function setSidebar(open, save) {
  sidebarOpen = open;
  $("sidebar").dataset.open = String(open);
  const t = open ? tr("sidebar.collapse", "Collapse the chat list") : tr("sidebar.expand", "Open the chat list");
  $("sidebar-toggle").title = t; $("sidebar-toggle").setAttribute("aria-label", t);
  $("sidebar-toggle").setAttribute("aria-expanded", String(open));
  if (save) store.set("sidebar", open);
}

// a chat that was branched from another says so, and links back while the original is still in the list
function renderParent() {
  const bar = $("chat-parent");
  const p = listOn && chat ? chat.parent : null;
  bar.hidden = !p;
  if (!p) return;
  const alive = chats.some((c) => c.id === p.id);
  bar.innerHTML = "";
  bar.appendChild(node("span", "muted", tr("branch.from", "Branched from “{title}”", {title: p.title})));
  if (alive) {
    const b = node("button", "st-btn st-btn--secondary", tr("branch.open", "Open the original"));
    b.type = "button";
    b.onclick = () => openChat(p.id);
    bar.appendChild(b);
  }
}

// ------------------------------------------------------------------ edit, regenerate, go back (#2615, #3823)
// Every change keeps the messages it replaced for one Undo: a new question, another chat or a reload ends it. The controls
// are off while an answer is written (stop it first), while something is open, and while a message waits to be sent.
const historyLocked = () => !!busy || !!panel || !!pending;
function clearUndo() { undoState = null; renderUndoBar(); }
function renderUndoBar() {
  let el = $("history-undo");
  if (!settings.chatEdit || !undoState) { if (el) el.remove(); return; }
  if (!el) {
    el = node("div", "history-undo");
    el.id = "history-undo";
    el.setAttribute("role", "status");
    el.innerHTML = "<span></span><button type=\"button\" class=\"st-btn st-btn--secondary\"></button>";
    el.querySelector("button").onclick = undoHistory;
    $("composer").before(el);
  }
  el.querySelector("span").textContent = undoState.text;
  el.querySelector("button").textContent = tr("undo", "Undo");
  el.querySelector("button").disabled = historyLocked();
}
// replace the messages with `next`; text says what happened, for the Undo bar
function commit(next, text) {
  undoState = {messages, text, inserted: undefined, draftBefore: null};
  setMessages(next);
  saveChat();
  renderChat();
  return undoState;
}
function undoHistory() {
  if (!settings.chatEdit || !undoState || historyLocked()) return false;
  const u = undoState;
  setMessages(u.messages);
  if (u.inserted !== undefined && $("input").value === u.inserted && u.draftBefore) {   // the box still holds what the rewind put there
    $("input").value = u.draftBefore.text;
    attachments = u.draftBefore.attachments;
    renderAttachments(); autosize();
  }
  undoState = null;
  saveChat();
  renderChat();
  $("input").focus();
  return true;
}
const hiddenText = (n) => tr("hist.hidden", {one: "{n} message hidden", other: "{n} messages hidden"}, {n});

function msgActions(m, i) {
  if (!settings.chatEdit) return null;
  if (busy && busy.msg === m) return null;              // the answer being written has no buttons until it is done
  const row = node("div", "history-actions");
  const lock = historyLocked();
  const add = (label, title, run) => {
    const b = node("button", "st-btn st-btn--secondary", label);
    b.type = "button"; b.title = title; b.disabled = lock; b.onclick = run;
    row.appendChild(b);
  };
  const last = i === messages.length - 1;
  if (m.role === "assistant" || last) {
    add(tr("hist.regenerate", "Regenerate"), tr("hist.regenerateTitle", "Ask for a new answer to this question. Tools may run again."), () => regenerateAt(i));
  }
  if (m.role === "assistant") add(tr("hist.editAnswer", "Edit answer"), tr("hist.editAnswerTitle", "Correct the answer's text. No request is sent."), () => editAnswerAt(i));
  add(tr("hist.rewind", "Rewind to here"), tr("hist.rewindTitle", "Go back to this point in the chat"), () => openRewind(i));
  return row;
}
// true when a history change may start now (and says why not when it may not)
function historyReady() {
  if (!settings.chatEdit) return false;
  if (busy) { stillWriting(); return false; }
  if (panel) { toast("warn", tr("hist.finishFirst", "Finish what is open first"), tr("hist.finishFirstText", "Save it or press Cancel.")); return false; }
  if (pending) { toast("warn", tr("hist.pendingFirst", "A message is waiting"), tr("hist.pendingFirstText", "Send it or take it back first.")); return false; }
  return true;
}
// the action rows under the messages follow the switch, without replacing any message (an answer may be streaming into one)
function syncActions() {
  for (const el of $("chat").querySelectorAll(".st-msg")) {
    const i = +el.dataset.i;
    const old = el.querySelector(".history-actions");
    if (old) old.remove();
    const row = messages[i] ? msgActions(messages[i], i) : null;
    if (row) el.appendChild(row);
  }
}
function closePanel() {
  if (!panel) return;
  const {el} = panel;
  const open = el.querySelector(".history-panel, .history-editor");
  if (open) open.remove();
  delete el.dataset.editing;
  panel = null;
  setBusy(!!busy);
}
function regenerateAt(i) {
  if (!historyReady()) return false;
  const plan = H.regenerate(messages, i);
  if (!plan) return false;
  if (H.lostAttachments(messages[plan.keep.length - 1])) {
    toast("warn", tr("hist.lostTitle", "Attachments need to be added again"), tr("hist.lostText", "This browser kept their names, not their contents. Start a new chat and attach them again."), 7000);
    return false;
  }
  commit(plan.keep, tr("hist.replaced", "The answer was replaced"));
  return generateReply();
}

// edit an answer: its text, in place. The old thinking and tool calls go, and so do the messages after it.
function editAnswerAt(i) {
  if (!historyReady() || !messages[i]) return false;
  const m = messages[i], el = $("chat").querySelector(`[data-i="${i}"]`);
  const later = messages.length - i - 1;
  const box = node("div", "history-editor");
  box.innerHTML = "<label></label><textarea class=\"st-input\" rows=\"6\"></textarea><p class=\"muted small\"></p>" +
    "<div class=\"history-editor__actions\"><button type=\"button\" class=\"st-btn st-btn--primary\" data-edit-save></button>" +
    "<button type=\"button\" class=\"st-btn st-btn--secondary\" data-edit-cancel></button></div>";
  const label = tr("hist.editLabel", "Edit the answer");
  box.querySelector("label").textContent = label;
  const input = box.querySelector("textarea");
  input.setAttribute("aria-label", label);
  input.value = m.text || "";
  box.querySelector("p").textContent = (later ? tr("hist.editRemoves", {one: "Saving hides the {n} message after it. ", other: "Saving hides the {n} messages after it. "}, {n: later}) : "") +
    tr("hist.editNote", "The answer's old thinking and tool calls are removed. No request is sent.");
  const save = box.querySelector("[data-edit-save]");
  save.textContent = tr("hist.save", "Save");
  box.querySelector("[data-edit-cancel]").textContent = tr("cancel", "Cancel");
  save.onclick = () => saveAnswerEdit(i, input.value);
  box.querySelector("[data-edit-cancel]").onclick = closePanel;
  const imeKey = StrataIme.watch(input);              // an Escape that cancels an IME conversion does not close the editor (#5071)
  input.onkeydown = (e) => {
    if (imeKey(e)) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closePanel(); }
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); save.click(); }
  };
  el.dataset.editing = "true";
  el.appendChild(box);
  panel = {kind: "edit", index: i, el};
  setBusy(!!busy);
  input.focus();
  input.scrollIntoView({block: "nearest"});
  return true;
}
function saveAnswerEdit(i, text) {
  if (busy || !panel || panel.kind !== "edit" || panel.index !== i) return false;
  if (typeof text !== "string" || !text.trim()) { toast("warn", tr("hist.empty", "The answer is empty"), tr("hist.emptyText", "Write something before saving.")); return false; }
  const plan = H.editAnswer(messages, i, text, tr("hist.edited", "Edited"));
  if (!plan) return false;
  closePanel();
  commit(plan.keep, plan.hidden ? tr("hist.editedHidden", {one: "Answer edited, {n} message hidden", other: "Answer edited, {n} messages hidden"}, {n: plan.hidden})
                                : tr("hist.editedOnly", "Answer edited"));
  return true;
}

// "Rewind to here" asks what to do (#3823): go back HERE (this chat, with an Undo) or BRANCH (a new chat, this one stays)
function openRewind(i) {
  if (!historyReady() || !messages[i]) return false;
  const m = messages[i], el = $("chat").querySelector(`[data-i="${i}"]`);
  const user = m.role === "user";
  const box = node("div", "history-panel");
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", tr("rewind.title", "Rewind to here"));
  const choice = (label, text, run, primary) => {
    const row = node("div", "history-choice");
    const b = node("button", `st-btn ${primary ? "st-btn--primary" : "st-btn--secondary"}`, label);
    b.type = "button"; b.onclick = run;
    row.appendChild(b);
    row.appendChild(node("span", "muted small", text));
    box.appendChild(row);
  };
  choice(user ? tr("rewind.hereUser", "Edit and send again here") : tr("rewind.hereAnswer", "Continue from here"),
         user ? tr("rewind.hereUserText", "Hides this message and the ones after it, and puts your message in the box below. Undo brings them back.")
              : tr("rewind.hereAnswerText", "Hides the messages after this answer. Undo brings them back."),
         () => rewindHere(i), true);
  if (listOn) {
    choice(tr("rewind.branch", "Branch from here"),
           user ? tr("rewind.branchUserText", "Starts a new chat with the messages before this one, and puts your message in its box. This chat stays as it is.")
                : tr("rewind.branchAnswerText", "Starts a new chat with the messages up to this answer. This chat stays as it is."),
           () => branchHere(i), false);
  } else {
    box.appendChild(node("p", "muted small", tr("rewind.noList", "To start a new chat from here instead, turn on Saved chats in Chat settings.")));
  }
  const cancel = node("button", "st-btn st-btn--secondary", tr("cancel", "Cancel"));
  cancel.type = "button"; cancel.onclick = closePanel;
  box.appendChild(cancel);
  box.onkeydown = (e) => { if (e.key === "Escape") { e.preventDefault(); closePanel(); } };
  el.appendChild(box);
  panel = {kind: "rewind", index: i, el};
  setBusy(!!busy);
  box.querySelector("button").focus();
  box.scrollIntoView({block: "nearest"});
  return true;
}
function fillBox(draft) {
  $("input").value = draft.text;
  attachments = [...draft.images, ...draft.files];
  renderAttachments();
  autosize();
  if (draft.lost) toast("warn", tr("hist.lostTitle", "Attachments need to be added again"), tr("hist.lostText2", "This browser kept their names, not their contents. Attach them again."), 7000);
}
function rewindHere(i) {
  if (!settings.chatEdit || busy || pending || !panel || panel.kind !== "rewind") return false;     // called from the open panel
  const plan = H.rewind(messages, i);
  if (!plan) return false;
  const draftBefore = {text: $("input").value, attachments: attachments.slice()};
  closePanel();
  const u = commit(plan.keep, plan.hidden ? hiddenText(plan.hidden) : tr("hist.nothingHidden", "Back at this message"));
  if (plan.draft) { u.draftBefore = draftBefore; fillBox(plan.draft); u.inserted = $("input").value; }
  $("input").focus();
  return true;
}
function branchHere(i) {
  if (!listOn || busy || pending || !panel || panel.kind !== "rewind") return false;
  const plan = H.rewind(messages, i);
  if (!plan) return false;
  closePanel();
  const prev = chatId;
  const c = H.branch(chat, plan.keep, plan.keep.length, tr("branch.title", "Branch of {title}", {title: H.chatTitle(chat, untitled())}));
  chats.push(c);
  showChat(c);
  if (plan.draft) fillBox(plan.draft);
  $("input").focus();
  toast("info", tr("branch.started", "Branch started"), tr("branch.startedText", "The chat you were in is unchanged, in the list on the left."), 8000,
        {label: tr("branch.back", "Back to it"), run: () => openChat(prev)});
  return true;
}

// ------------------------------------------------------------------ wiring (called once by app.js)
function initChats() {
  $("sidebar-toggle").onclick = () => setSidebar(!sidebarOpen, true);
  $("sidebar-new").onclick = startChat;
  $("sidebar-import").onclick = () => $("sidebar-import-file").click();
  $("sidebar-import-file").addEventListener("change", (e) => { importChats(e.target.files); e.target.value = ""; });
  $("sidebar-search").addEventListener("input", () => { sidebarQuery = $("sidebar-search").value; renderSidebar(); });
  $("sidebar-list").addEventListener("click", (e) => {
    // a click inside the rename field is caret placement, not a click on the row: the row's handler would open the chat,
    // which re-renders the list and takes the field away mid-click
    if (e.target.closest(".chat-item__input")) return;
    const row = e.target.closest(".chat-item");
    if (!row) return;
    const c = chats.find((x) => x.id === row.dataset.id);
    if (!c) return;
    if (e.target.closest("[data-delete]")) { deleteChat(c); return; }
    if (e.target.closest("[data-rename]")) { renameChat(row, c); return; }
    openChat(c.id);
  });
  // a narrow screen starts with the list closed so the chat has room
  setSidebar(store.get("sidebar", true) && !matchMedia("(max-width: 760px)").matches, false);
}

// serve/web/app.js - the Strata web app: Chat, Monitor, About. No framework, no network beyond this server.
// The Monitor tab rebuilds PR #22's dashboard idea (code-martin) on the server's own /metrics.
"use strict";

const $ = (id) => document.getElementById(id);
const SPRITE = "/api/workstation/strata/ui/web/sprite.svg";
const icon = (name, cls = "st-icon") => `<svg class="${cls}" aria-hidden="true"><use href="${SPRITE}#i-${name}"/></svg>`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const fmt = (n, d = 0) => (n == null || Number.isNaN(n) ? "–" : Number(n).toLocaleString(undefined, {maximumFractionDigits: d, minimumFractionDigits: d}));
const kfmt = (n) => (n == null ? "–" : n >= 1000 ? `${fmt(n / 1000, n >= 10000 ? 0 : 1)}k` : fmt(n));
// a context size: 32768 -> "32K" (powers of two), else like kfmt
const ctxfmt = (n) => (n && n % 1024 === 0 ? `${fmt(n / 1024)}K` : kfmt(n));
const gb = (b, d = 1) => (b == null ? "–" : fmt(b / 1073741824, d));   // memory: binary GB, as Windows shows it

const store = {
  get(k, d) { try { const v = localStorage.getItem("strata." + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("strata." + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
};

// ------------------------------------------------------------------ toasts
function toast(kind, title, text = "", ms = 3500, action = null) {
  const names = {info: "info", success: "check", warn: "warning", error: "error"};
  const el = document.createElement("div");
  el.className = `st-toast st-toast--${kind}`;
  el.innerHTML = `${icon(names[kind] || "info")}<div><div class="st-toast__title"></div><div class="t-text"></div></div>`;
  el.querySelector(".st-toast__title").textContent = title;
  el.querySelector(".t-text").textContent = text;
  if (action) {
    const b = document.createElement("button");
    b.className = "st-btn st-btn--secondary";
    b.style.height = "32px";
    b.style.marginLeft = "auto";
    b.textContent = action.label;
    b.onclick = () => { action.run(); el.remove(); };
    el.appendChild(b);
  }
  $("toasts").appendChild(el);
  setTimeout(() => el.remove(), ms);
}

async function copyText(text, btn) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {                                   // http on another host: no async clipboard
    const ta = document.createElement("textarea");
    ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
  }
  if (btn) {
    const use = btn.querySelector("use");
    use.setAttribute("href", `${SPRITE}#i-check`);
    setTimeout(() => use.setAttribute("href", `${SPRITE}#i-copy`), 1500);
  }
  toast("success", tr("toast.copied", "Copied to clipboard"), "", 1800);
}

// ------------------------------------------------------------------ theme and tabs
// the system's theme until the user picks one (only a click is saved)
function setTheme(t, save) {
  strataRoot.dataset.theme = t;
  if (save) { try { localStorage.setItem("strata.theme", t); } catch (e) {} onNativeTheme(t); }
  $("theme-icon").setAttribute("href", `${SPRITE}#i-${t === "dark" ? "sun" : "moon"}`);
  $("dark-toggle").setAttribute("aria-checked", String(t === "dark"));
  refreshPreviews();                                  // the preview frames carry the page's colours
}
const flipTheme = () => setTheme(strataRoot.dataset.theme === "dark" ? "light" : "dark", true);
$("theme-btn").onclick = flipTheme;
$("dark-toggle").onclick = flipTheme;
setTheme(nodeRoot.dataset.theme || "light", false);
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
  let saved = null;
  try { saved = localStorage.getItem("strata.theme"); } catch (err) { /* ignore */ }
  if (!saved) setTheme(nodeRoot.dataset.theme || (e.matches ? "dark" : "light"), false);
});

let tab = "chat";
const bootHash = "#"+initialTab;                       // the tab asked for in the address, kept for a tab that shows later (Experts)
function showTab(name) {
  tab = ["chat", "images", "monitor", "experts", "about"].includes(name) ? name : "chat";
  if (tab === "experts" && $("tab-btn-experts").hidden) tab = "chat";          // only when the model saves its expert profile (#5723)
  
  for (const v of ["chat", "images", "monitor", "experts", "about"]) $(`view-${v}`).hidden = v !== tab;
  if (tab === "experts") StrataExperts.start($("view-experts")); else StrataExperts.stop();
  if (tab === "images") $("img-prompt").focus();

  if (tab === "chat" && !strataRoot.hidden) $("input").focus();
  if (tab === "monitor") loadMcp();
  if (tab === "about") loadConfig();
  if (lastMetrics) render(lastMetrics);
}



// ------------------------------------------------------------------ server access
let apiKey = store.get("apikey", "");
function headers(json = false) {
  const h = {};
  if (apiKey) h.Authorization = "Bearer " + apiKey;
  if (json) h["Content-Type"] = "application/json";
  return h;
}
$("api-key").value = apiKey;
function saveApiKey(notify = false) {
  apiKey = $("api-key").value.trim();                // usable even when browser storage is blocked or full
  const saved = store.set("apikey", apiKey);
  if (notify) {
    if (saved) toast("success", "API key saved", "Kept in this browser only.");
    else toast("warn", "API key used for this page only", "Browser storage is unavailable. Enter it again after reloading.");
  }
}
$("api-key").oninput = () => saveApiKey();
$("api-key").onchange = () => saveApiKey(true);

let health = {model: "strata", family: null, images: false, max_context: 0};
function thinkingForFamily(v, family = health && health.family) {
  if (family === "hy4") {
    if (v === "none" || v === "no_think" || v === "off") return "none";
    if (v === "max" || v === "xhigh") return "max";
    return "high";
  }
  if (family === "inkling2") return v === "max" ? "high" : (v || "low");     // the model's own levels: none (0), low (0.2), medium (0.7), high (0.9)
  return v === "max" ? "high" : (v || "high");
}
function syncThinkingUI() {
  const fam = health && health.family;
  const isHy4 = fam === "hy4";
  if ($("thinking-field")) $("thinking-field").hidden = false;
  if ($("show-thinking-row")) $("show-thinking-row").hidden = false;
  const seg = $("s-thinking");
  if (seg) {
    seg.classList.toggle("seg--3", isHy4);
    for (const b of seg.children) {
      const v = b.dataset.v;
      if (v === "low" || v === "medium") b.hidden = isHy4;
      else if (v === "max") b.hidden = !isHy4;
    }
  }
}
// the texts that depend on what this server offers: the empty chat's line and the attach button's hint
function renderEmptyChat() {
  $("attach-btn").title = health.images ? tr("composer.attachPictures", "Attach a text file or a picture (or drop it here)")
                                        : tr("composer.attach", "Attach a text file (or drop it here). Pictures are not available with this model.");
  $("chat-empty-sub").textContent = tr("chat.emptyModel", "{model} runs on this PC. Nothing leaves it.", {model: health.model});
}
async function loadHealth() {
  try {
    const response=await fetch("health"); if(!response.ok)throw new Error("Service offline"); health=await response.json();
    // Inkling-2-Mini: a page that never saved a thinking level starts at the server's own default level (low), not at the Qwen default (high)
    if (health.family === "inkling2" && typeof settings !== "undefined" && !(store.get("sampling", {}) || {}).thinking) settings.thinking = "low";
    renderEmptyChat();
    syncThinkingUI();
    $("tab-btn-images").hidden = !health.image_generation;
    if (desiredTab === "images" && health.image_generation && !strataRoot.hidden) showTab("images");
    StrataExperts.init({headers, timeStr});
    StrataExperts.probe().then((on) => { $("tab-btn-experts").hidden = !on; if (on && desiredTab === "experts" && !strataRoot.hidden) showTab("experts"); alignHeader(); fitHeader(); });
  } catch (e) {
    setTimeout(loadHealth, 2000);
  }
}

// ------------------------------------------------------------------ Monitor
const METRICS = [
  {key: "model", label: "Model", icon: "info", unit: ""},
  {key: "speed", label: "Speed", icon: "gauge", unit: "t/s", series: "tok_s"},
  // #5484: what the load is (NVML, amdgpu and the Mac report time busy, not compute in use)
  {key: "gpu", label: "GPU load", icon: "gpu", unit: "%", series: "gpu_util", max: 100,
   hint: "Share of the time the GPU had work to do. It does not say how much of its compute is in use."},
  {key: "vram", label: "VRAM", icon: "layers", unit: "GB", series: "gpu_mem_used"},
  {key: "temp", label: "GPU temp", icon: "thermometer", unit: "°C", series: "gpu_temp", tone: "warn"},
  {key: "power", label: "Power", icon: "bolt", unit: "W", series: "gpu_power"},
  {key: "pcie", label: "PCIe", icon: "link", unit: "", series: "gpu_pcie_rx_mb", tone: "info"},
  {key: "cpu", label: "CPU", icon: "cpu", unit: "%", series: "cpu", max: 100},
  {key: "disk", label: "Disk read", icon: "disk", unit: "MB/s", series: "disk_read_mb", tone: "info"},
];
$("metrics").innerHTML = METRICS.map((m) => `
  <div class="st-card metric-card${m.key === "model" ? " model-card" : ""}"><div class="st-metric">
    <span class="st-metric__label" id="ml-${m.key}"${m.hint ? ` title="${esc(m.hint)}"` : ""}>${icon(m.icon, "st-icon st-icon--sm")}${esc(m.label)}</span>
    ${m.key === "speed" ? `<div class="speed-values">
      <div><span class="st-metric__value" id="mv-speed">-</span><span class="st-metric__sub" id="ms-speed">Decode</span><span class="st-metric__sub speed-range" id="sr-speed"></span></div>
      <div class="speed-prefill"><span class="st-metric__value" id="mv-prefill">-</span><span class="st-metric__sub" id="ms-prefill">Prefill</span><span class="st-metric__sub speed-range" id="sr-prefill"></span></div>
    </div>` : m.key === "model" ? `<span class="st-metric__value model-card__name" id="mv-model">–</span>
    <span class="st-metric__sub" id="ms-model"></span>` : `<span class="st-metric__value" id="mv-${m.key}">–</span>
    <span class="st-metric__sub" id="ms-${m.key}"></span>${m.key === "temp" || m.key === "power" ? `<span class="st-metric__sub speed-range" id="sr-${m.key}"></span>` : ""}`}
    ${m.key === "model" ? `<div class="model-card__facts" id="model-facts"></div>` : `<svg class="st-metric__spark" id="sp-${m.key}" viewBox="0 0 100 32" preserveAspectRatio="none"${m.tone ? ` data-tone="${m.tone}"` : ""}>
      <path class="area" fill="currentColor" opacity=".12"/><path class="line" fill="none" stroke="currentColor"
      stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
      ${m.key === "speed" ? `<g id="sp-prefill" class="speed-prefill"><path class="area" fill="currentColor" opacity=".12"/>
      <path class="line" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"
      stroke-linecap="round" vector-effect="non-scaling-stroke"/></g>` : ""}</svg>`}</div></div>`).join("");

function spark(id, values, max) {
  const svg = $(id);
  const v = (values || []).map((x) => (x == null ? 0 : x));
  if (v.length < 2) { svg.querySelector(".line").setAttribute("d", ""); svg.querySelector(".area").setAttribute("d", ""); return; }
  const top = Math.max(max || 0, ...v, 1);
  const pts = v.map((x, i) => [(i / (v.length - 1)) * 100, 30 - (x / top) * 26]);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(2)},${p[1].toFixed(2)}`).join("");
  svg.querySelector(".line").setAttribute("d", line);
  svg.querySelector(".area").setAttribute("d", `${line}L100,32L0,32Z`);
}
function setMetric(key, value, unit, sub, why) {
  $(`mv-${key}`).innerHTML = value == null ? "–" : `${esc(value)}${unit ? `<small>${esc(unit)}</small>` : ""}`;
  $(`ms-${key}`).textContent = sub || "";
  // why a card has no reading (the server's gpu_note), on its line and as its tooltip (#5457)
  $(`ms-${key}`).title = why || "";
}

let lastMetrics = null, metricsFailures = 0, keyWarned = false, mcpTick = 0;
let metricsEpoch = 0;
// After Load or Unload returns, a poll that started earlier can still say the opposite. Hold the POST's state until a later
// poll agrees, or until the first poll that started after the POST arrives. (PR #3550 by sakuumomo)
let metricsHold = null;
let reqShowAll = false;   // the Monitor's request table: the last 12, or every one the server keeps (issue #35)
function metricsAgree(live, state) {
  const s = (live && live.state) || "";
  if (state === "unloaded") return s === "unloaded";
  return s !== "" && s !== "unloaded";
}
// #7063: the 401 messages say where the key comes from, in one more sentence
const keyFrom = () => tr("toast.keyFrom", "That is the key the server was started with: --api-key, STRATA_API_KEY, the run config's api_key, or the sk-strata- key that strata launch made when sharing beyond this computer.");
async function poll() {
  const epoch = ++metricsEpoch;
  try {
    const r = await fetch(reqShowAll ? "metrics?requests=all" : "metrics", {headers: headers()});
    if (r.status === 401) {
      setPill("error", tr("pill.keyNeeded", "API key needed"));
      if (!keyWarned) { keyWarned = true; toast("warn", tr("pill.keyNeeded", "API key needed"), tr("toast.keyAbout", "This server needs a key: add it under About > Settings.") + " " + keyFrom(), 12000); }
    } else if (r.ok) {
      const m = await r.json();
      if (metricsHold && epoch <= metricsHold.after && !metricsAgree(m.live, metricsHold.state)) {
        setTimeout(poll, 1000);
        return;
      }
      if (metricsHold && (metricsAgree(m.live, metricsHold.state) || epoch > metricsHold.after)) metricsHold = null;
      lastMetrics = m;
      metricsFailures = 0;
      render(lastMetrics);
      if(hostSnapshot)updateUnifiedHost(hostSnapshot);
    } else {
      throw new Error(`HTTP ${r.status}`);
    }
  } catch (e) {
    if (++metricsFailures === 3) {setPill("error", tr("pill.unreachable", "Server not reachable")); if(hostSnapshot)updateUnifiedHost(hostSnapshot);}
  }
  if (tab === "monitor" && ++mcpTick % 10 === 0) loadMcp();       // server states change rarely: every 10 s
  setTimeout(poll, 1000);
}

function setPill(state, text) {
  $("pill").dataset.state = state === "error" ? "queued" : state;
  $("pill-text").textContent = text;
  // a poll re-sets the sentence every second; refit only when its text changed
  if (text !== lastPillText) { lastPillText = text; fitHeader(); }
}
let lastPillText = null;
// The pill's sentence is the first thing the header row can spare when it runs out of room.
function fitHeader() {
  const header = nodeRoot.querySelector(".aw-sidebar");
  if (!header) return;
  header.classList.remove("st-header--clip");
  if (header.scrollWidth > header.clientWidth) header.classList.add("st-header--clip");
}
window.addEventListener("resize", fitHeader);

// ------------------------------------------------------------------ Load / Unload (POST /load, /unload: the header button)
// Metrics stay "unloaded" until the engine is READY, so a turn or an image job on this page has to paint Loading itself.
// modelOp covers the button's own POST, which returns before the next poll can agree.
let modelOp = null;
let imageBusy = false;
function pageBusy() { return busy != null || imageBusy; }
// "generating an image" is the job a refresh can see. imageBusy is this page's POST before that phase is published. A chat
// phase already on the metrics wins, because Stop still stops that reply.
function imageLive(live) {
  if (live && live.phase === "generating an image") return true;
  const state = live && live.state;
  if (state === "reading" || state === "generating") return false;
  return imageBusy;
}
function paintLive() { if (lastMetrics) render(lastMetrics); }
function turnBlocksUnload(live) {
  const state = (live && live.state) || "";
  return pageBusy() || state === "reading" || state === "generating" || (live && live.queued > 0);
}
function setModelButton(text, title, disabled) {
  const btn = $("unload-btn");
  btn.textContent = text; btn.title = title; btn.disabled = disabled;
  fitHeader();
}
function modelButton(live) {
  if (modelOp === "load") return setModelButton(tr("model.loading", "Loading…"), tr("model.loadingTitle", "The model is loading"), true);
  if (modelOp === "unload") return setModelButton(tr("model.unloading", "Unloading…"), tr("model.unloadingTitle", "The model is unloading"), true);
  const state = (live && live.state) || "";
  const metricsBusy = state === "reading" || state === "generating" || (live && live.queued > 0);
  const imageNow = imageLive(live);
  const unload = tr("model.unload", "Unload");
  if (state === "unloaded") {
    if (imageNow) return setModelButton(tr("model.loading", "Loading…"), tr("model.imageLoading", "An image is already loading the model"), true);
    if (pageBusy()) return setModelButton(tr("model.loading", "Loading…"), tr("model.replyLoading", "A reply is already loading the model"), true);
    return setModelButton(tr("model.load", "Load"), tr("model.loadTitle", "Load the model now. A message also loads it."), false);
  }
  if (imageNow) return setModelButton(unload, tr("model.imageBusy", "An image is generating. It finishes on its own."), true);
  if (!state) return setModelButton("…", tr("model.waiting", "Waiting for the server"), true);
  if (metricsBusy || pageBusy()) return setModelButton(unload, tr("model.stopFirst", "Stop the reply, then unload"), true);
  return setModelButton(unload, tr("model.unloadTitle", "Unload the model and free the GPU"), false);
}
$("unload-btn").onclick = async () => {
  if (modelOp) return;
  const live = (lastMetrics && lastMetrics.live) || {};
  const loading = live.state === "unloaded";
  const busyCopy = (sample, stillLoading) => stillLoading
    ? (imageLive(sample) ? tr("model.imageLoadingDot", "An image is already loading the model.") : tr("model.replyLoadingDot", "A reply is already loading the model."))
    : (imageLive(sample) ? tr("model.imageBusy", "An image is generating. It finishes on its own.") : tr("model.stopFirstDot", "Stop the reply, then unload."));
  if (loading ? pageBusy() : turnBlocksUnload(live)) {
    toast("warn", tr("model.busy", "Model is busy"), busyCopy(live, loading));
    return;
  }
  if (!loading && !confirm(tr("model.confirmUnload", "Unload the model and free the GPU? Load, or the next message, brings it back."))) return;
  // confirm() blocks the poll. Yield so a sample that arrived during the dialog is applied. A confirmed Unload stays an unload.
  if (!loading) {
    modelOp = "unload";
    modelButton(live);
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  const now = (lastMetrics && lastMetrics.live) || {};
  const loadingNow = loading;
  if (loadingNow ? pageBusy() : turnBlocksUnload(now)) {
    modelOp = null;
    if (lastMetrics) render(lastMetrics); else modelButton(now);
    toast("warn", tr("model.busy", "Model is busy"), busyCopy(now, loadingNow));
    return;
  }
  modelOp = loadingNow ? "load" : "unload";
  modelButton(now);
  if (loadingNow) toast("info", tr("model.loadingToast", "Loading the model"), tr("model.fewMinutes", "This can take a few minutes."));
  const remember = (state) => {
    if (!lastMetrics) lastMetrics = {};
    lastMetrics.live = Object.assign({}, lastMetrics.live, {state, queued: 0});
    metricsHold = {state, after: metricsEpoch};
  };
  try {
    const r = await fetch(loadingNow ? "load" : "unload", {method: "POST", headers: headers(true), body: "{}"});
    let body = {};
    try { body = await r.json(); } catch (e) { /* the connection dropped */ }
    const status = body.status || "";
    const msg = (body.error && body.error.message) ||
                (r.status === 401 ? tr("toast.keyAbout2", "API key needed: add it under About > Settings.") + " " + keyFrom() : tr("toast.httpAnswer", "The server answered HTTP {code}.", {code: r.status}));
    const failTitle = loadingNow ? tr("model.loadFailed", "Load failed") : tr("model.unloadFailed", "Unload failed");
    if (loadingNow) {
      if (r.ok && status === "loaded") {
        remember("idle");
        toast("success", tr("model.loaded", "Model loaded"), tr("model.gpuInUse", "The GPU is in use."));
      } else {
        toast("error", failTitle, msg);
      }
    } else if (status === "unloaded" || status === "not loaded") {
      remember("unloaded");
      toast(status === "unloaded" ? "success" : "info",
            status === "unloaded" ? tr("model.unloaded", "Model unloaded") : tr("model.alreadyUnloaded", "Already unloaded"),
            tr("model.gpuFree", "The GPU is free. Load, or the next message, brings it back."));
    } else if (r.status === 409 || status === "busy") {
      let sample = (lastMetrics && lastMetrics.live) || {};
      try {
        const mr = await fetch("metrics", {headers: headers()});
        if (mr.ok) {
          const m = await mr.json();
          if (m && m.live) { sample = m.live; lastMetrics = m; }
        }
      } catch (e) { /* the 409 body has no phase */ }
      toast("warn", tr("model.busy", "Model is busy"), imageLive(sample)
        ? tr("model.imageBusy", "An image is generating. It finishes on its own.") : tr("model.stopFirstDot", "Stop the reply, then unload."));
    } else if (status === "unsupported") {
      toast("error", tr("model.unsupported", "Unload is not available"), "");
    } else {
      toast("error", failTitle, msg);
    }
  } catch (e) {
    toast("error", loadingNow ? tr("model.loadFailed", "Load failed") : tr("model.unloadFailed", "Unload failed"), tr("model.noAnswer", "The server did not answer."));
  } finally {
    modelOp = null;
    if (lastMetrics) render(lastMetrics); else modelButton({});
  }
};

function render(m) {
  const live = m.live || {}, hw = m.hardware || {}, st = m.hardware_static || {}, eng = m.engine || {}, h = m.history || {};
  const last = (m.requests || [])[0];
  // the header pill. modelOp and a local load win over "N queued": with parallel requests, queued stays up through
  // ensure_loaded(), and metrics stay "unloaded" until the engine is READY. An image POST in that window is still a load.
  const localLoad = live.state === "unloaded" && (busy != null || imageBusy);
  if (modelOp === "load") {
    setPill("idle", tr("model.loading", "Loading…"));
  } else if (modelOp === "unload") {
    setPill("idle", tr("model.unloading", "Unloading…"));
  } else if (localLoad) {
    setPill("idle", tr("model.loading", "Loading…"));
  } else if (imageLive(live)) {
    setPill("reading", tr("pill.image", "Generating image…"));
  } else if (live.state === "reading") {
    const pct = live.prompt_total ? Math.round((100 * live.prompt_read) / live.prompt_total) : null;
    setPill("reading", pct != null ? tr("pill.readingPct", "Reading prompt · {pct}%", {pct}) : tr("pill.reading", "Reading prompt"));
  } else if (live.state === "generating") {
    setPill("generating", tr("pill.generating", "Generating · {rate} tok/s", {rate: fmt(live.tok_s, 1)}));
  } else if (live.state === "unloaded") {
    setPill("idle", tr("pill.unloaded", "Unloaded"));
  } else {
    setPill("idle", tr("pill.idle", "Idle"));
  }
  modelButton(live);
  if (!modelOp && !localLoad && live.queued > 0) setPill("queued", tr("pill.queued", "{n} queued", {n: live.queued}));
  if (tab === "monitor") renderMonitor(live, hw, st, eng, h, last, m.requests || [], m.totals, m.requests_kept);
  if (tab === "monitor") renderConvCache(m.conversation_cache);
  if (tab === "about") renderAbout(eng, hw, st);
}

// #596: the conversation cache - the prompt's state the engine keeps between requests (always), and the whole
// conversations it parks in RAM when "--conversation-cache-mib N" is in the run config's args (opt-in)
function since(t) {
  if (!t) return "";
  const s = Math.max(0, Date.now() / 1000 - t);
  return s < 60 ? "just now" : s < 3600 ? `${fmt(s / 60)} min ago` : `${fmt(s / 3600, 1)} h ago`;
}
function renderConvCache(c) {
  $("cc-card").hidden = !c;
  if (!c) return;                                  // an older server
  const pct = (a, b) => (b ? `${Math.min(100, (100 * a) / b)}%` : "0%");
  $("cc-bars").hidden = !c.enabled;
  if (c.enabled) {
    $("cc-slots-text").textContent = `${fmt(c.parked)} / ${fmt(c.slots)}`;
    $("cc-slots-bar").style.width = pct(c.parked, c.slots);
    const budget = c.budget_mib * 1048576;
    $("cc-mem-text").textContent = `${gb(c.bytes)} / ${gb(budget)} GB`;
    $("cc-mem-bar").style.width = pct(c.bytes, budget);
  }
  $("cc-sum").textContent = c.requests ? `${fmt(c.requests_reused)} of ${fmt(c.requests)} requests reused part of their prompt` : "";
  const share = c.prompt_tokens ? ` (${fmt((100 * c.reused_tokens) / c.prompt_tokens)}% of all prompt tokens)` : "";
  const event = c.last_event ? `${c.last_event === "parked" ? "Parked" : "Restored"} ${fmt(c.last_tokens)} tokens, ${since(c.last_at)}` : null;
  facts($("cc-facts"), [
    ["Last request", c.last_prompt != null ? `${fmt(c.last_reused || 0)} of ${fmt(c.last_prompt)} prompt tokens reused` : null],
    ["Reused since start", c.requests ? `${fmt(c.reused_tokens)} tokens${share}` : null],
    ["Parked / restored", c.enabled ? `${fmt(c.parks)} / ${fmt(c.restores)}${c.evictions ? ` · ${fmt(c.evictions)} evicted` : ""}` : null],
    ["Last switch", c.enabled ? event : null],
  ]);
  $("cc-note").textContent = c.enabled
    ? "A request that continues a parked conversation gets its state back instead of reading it again; the oldest goes when the slots or the memory are full."
    : "The engine keeps the last conversation's state, so a follow-up reads only what is new. To keep several conversations (agents taking turns), add \"--conversation-cache-mib\", \"8192\" to the run config's args (docs/DETAILS.md).";
}

function renderTotals(t) {
  if (!t || !t.requests) return "";
  const since = new Date(t.since * 1000).toLocaleString([], {weekday: "short", hour: "2-digit", minute: "2-digit"});
  const read = t.prompt_tokens - t.reused;
  const pSpeed = t.prompt_ms > 0 && read > 0 ? ` at ${fmt(read / (t.prompt_ms / 1000))} tok/s` : "";
  const oSpeed = t.decode_ms > 0 && t.output_tokens > 0 ? ` at ${fmt(t.output_tokens / (t.decode_ms / 1000), 1)} tok/s` : "";
  return `Since ${since}: ${fmt(t.requests)} requests · ${fmt(read)} prompt tokens read${pSpeed} (${fmt(t.reused)} reused) · ` +
         `${fmt(t.output_tokens)} written${oSpeed}`;
}
/* The machine's PCIe link for the PCIe card: with several cards the one with the slowest link (gpu_pcie_bottleneck, which the server names
   from ONE card: its generation, width and the generation it can reach), else the top-level fields (one card, or a server from before it).
   gen is the generation the link can reach (NVML reports a lower one while a card is idle), cur the one it runs at now. */
function pcieLink(hw) {
  const b = hw && hw.gpu_pcie_bottleneck;
  if (b && (b.gen || b.gen_max) && b.width) return { gen: b.gen_max || b.gen, cur: b.gen || null, width: b.width, card: b.card };
  if (!hw) return { gen: null, cur: null, width: null, card: null };
  return { gen: hw.gpu_pcie_gen_max || hw.gpu_pcie_gen || null, cur: hw.gpu_pcie_gen || null, width: hw.gpu_pcie_width || null, card: null };
}

// The Speed card's min and max (#4968, from PR #4968 by noahark): the slowest and the fastest of the newest SPEED_KEPT requests, the same
// window the server keeps (GET /metrics?requests=all, newest last in its deque of 500). The page adds every polled request to its own
// map and drops the oldest past SPEED_KEPT, so an extreme the server has let go of is gone here too. A new totals window (a server
// restart) starts the map afresh from one full pull.
const SPEED_KEPT = 500;
let speedWin = new Map(), speedWinSince = null;
function keepNewest(map, cap) {
  if (map.size <= cap) return map;
  const rows = [...map.values()].sort((a, b) => (a.time || 0) - (b.time || 0));
  return new Map(rows.slice(-cap).map((r) => [r.id, r]));
}
const prefillOf = (r) => (r.prompt_ms > 0 && r.prompt_tokens != null && r.prompt_tokens - (r.reused || 0) > 0
                          ? (r.prompt_tokens - (r.reused || 0)) / (r.prompt_ms / 1000) : null);
function speedRange(rows) {
  const out = {};
  for (const [key, get] of [["decode", (r) => r.decode_tok_s], ["prefill", prefillOf]]) {
    const v = rows.map(get).filter((x) => x != null && x > 0);
    out[key] = v.length ? {min: Math.min(...v), max: Math.max(...v), n: v.length} : null;
  }
  return out;
}
async function pullSpeedWindow() {
  try {
    const r = await fetch("metrics?requests=all", {headers: headers()});
    if (r.ok) for (const q of ((await r.json()).requests || [])) if (q.id != null) speedWin.set(q.id, q);
    speedWin = keepNewest(speedWin, SPEED_KEPT);
    fillSpeedRange();
  } catch { /* the window stays as it is; the next polls add to it */ }
}
function fillSpeedRange() {
  const range = speedRange([...speedWin.values()]);
  for (const [id, key, d] of [["sr-speed", "decode", 1], ["sr-prefill", "prefill", 0]]) {
    const r = range[key], el = $(id);
    el.textContent = r ? `min ${fmt(r.min, d)} · max ${fmt(r.max, d)}` : "";
    el.title = r ? `The slowest and the fastest of the last ${fmt(r.n)} requests. The server keeps up to 500.` : "";
  }
}
// Power and temperature averages (#4968): a sample is taken at each poll while the server is working (queued, reading or generating;
// idle time is left out) and weighs the seconds since the poll before it, at most HW_GAP_S, so a page that polled less often (a
// background tab, another tab of this page) neither drops that time nor lets one sample stand for minutes. A new totals window or
// another model starts the averages afresh. They cover what this page has watched, and their tooltip says how long that was.
const HW_GAP_S = 2;
let hwWin = [], hwKey = null, hwLast = null;
function hwAverages(samples) {
  let secs = 0, pw = 0, ps = 0;
  const cols = samples.reduce((n, s) => Math.max(n, s.t.length), 0), tw = Array(cols).fill(0), ts = Array(cols).fill(0);
  for (const s of samples) {
    secs += s.w;
    if (s.p != null) { pw += s.w; ps += s.w * s.p; }
    s.t.forEach((x, c) => { if (x != null) { tw[c] += s.w; ts[c] += s.w * x; } });
  }
  return {seconds: secs, power: pw ? ps / pw : null, temps: tw.map((w, c) => (w ? ts[c] / w : null))};
}
function hwSample(win, last, now, hw, working) {
  const w = last == null ? 1 : Math.min(Math.max(now - last, 0), HW_GAP_S);
  if (!working || !w) return win;
  const g = [...(hw.gpus || [])].sort((a, b) => (a.index || 0) - (b.index || 0));
  if (!g.length && hw.gpu_power == null) return win;
  win.push({w, t: g.map((x) => x.temp), p: hw.gpu_power, names: g.map((x) => x.name)});
  return win.length > 21600 ? win.slice(-18000) : win;
}
const spanText = (s) => (s < 90 ? `${fmt(s)} s` : s < 5400 ? `${fmt(s / 60)} min` : `${fmt(s / 3600, 1)} h`);
function sampleHw(hw, working, key) {
  const now = Date.now() / 1000;
  if (hwKey !== key) { hwWin = []; hwKey = key; hwLast = null; }
  hwWin = hwSample(hwWin, hwLast, now, hw, working);
  hwLast = now;
  const avg = hwAverages(hwWin), span = spanText(avg.seconds);
  const pe = $("sr-power");
  if (pe) {
    pe.textContent = avg.power != null ? `avg ${fmt(avg.power)} W` : "";
    pe.title = avg.power != null ? `Average power while the server was working, over the ${span} this page has watched. Idle time is left out.` : "";
  }
  const te = $("sr-temp");
  if (te) {
    const any = avg.temps.some((x) => x != null);
    te.textContent = any ? `avg ${avg.temps.map((x) => (x == null ? "–" : fmt(x))).join(" / ")}` : "";
    const names = hwWin.length ? hwWin[hwWin.length - 1].names : [];
    const detail = avg.temps.map((x, i) => (x == null || !names[i] ? null : `${names[i]}: ${fmt(x)} °C`)).filter(Boolean).join(" · ");
    te.title = any ? `${detail ? detail + "\n" : ""}Average temperature of each card while the server was working, over the ${span} this page has watched. Idle time is left out.` : "";
  }
}

// The Context fill gauge (#4636, from PR #4636 by thisisspartan): the window split into what the engine already had cached, what is
// being read, the answer so far and what is free. While a request runs it reads the live row (reused is the RESUME prefix; prompt_read
// counts the reused part too); idle, the last request's prompt and answer show as cached, but only while that request's engine
// process is the one running now (after a restart the cache is gone). A request larger than the window scales the parts down and turns
// the percent red; 85 % and above is amber. `on` is the Model-state key: reading and generating light their row, a queued request says so.
function contextParts(live, eng, last, on) {
  const ctx = eng.max_context || 0;
  let cached = 0, read = 0, answer = 0;
  if (live.state === "reading" || live.state === "generating") {
    const p = live.prompt_tokens || 0;
    cached = Math.min(live.reused || 0, p);
    read = live.state === "generating" ? p - cached
         : Math.min(Math.max(0, (live.prompt_read || 0) - cached), p - cached);
    answer = live.state === "generating" ? Math.max(0, live.generated || 0) : 0;
  } else if (live.state === "idle" && last && !(eng.gen != null && last.gen != null && last.gen !== eng.gen)) {
    cached = (last.prompt_tokens || 0) + (last.output_tokens || 0);
  }
  const used = cached + read + answer, scale = ctx > 0 && used > ctx ? ctx / used : 1;
  const pct = ctx ? Math.round(Math.min(1, used / ctx) * 100) : null;
  return {ctx, cached, read, answer, used, free: Math.max(0, ctx - used), scale, pct,
          tone: ctx > 0 && used > ctx ? "danger" : pct != null && pct >= 85 ? "warn" : "",
          now: on === "reading" ? "read" : on === "generating" ? "answer" : null, queued: on === "queued"};
}
function renderContext(live, eng, last, on) {
  const c = contextParts(live, eng, last, on), ARC = 235.6;
  let at = 0;
  for (const k of ["cached", "read", "answer"]) {
    const len = c.ctx ? ARC * c[k] * c.scale / c.ctx : 0, el = $(`ctx-seg-${k}`);
    el.setAttribute("stroke-dasharray", `${len.toFixed(1)} 314.2`);
    el.setAttribute("stroke-dashoffset", `${(-at).toFixed(1)}`);
    el.style.opacity = len >= 1 ? "1" : "0";
    at += len;
  }
  $("ctx-pct").textContent = c.pct == null ? "–" : `${c.pct}%`;
  $("ctx-pct").dataset.tone = c.tone;
  $("ctx-sub").textContent = c.ctx ? `${kfmt(c.used)} / ${ctxfmt(c.ctx)}` : "–";
  for (const k of ["cached", "read", "answer", "free"]) {
    $(`ctx-leg-${k}`).textContent = c.ctx || k !== "free" ? kfmt(c[k]) : "–";
    $(`ctx-row-${k}`).classList.toggle("is-now", c.now === k);
  }
  $("ctx-note").hidden = !c.queued;
}
function renderMonitor(live, hw, st, eng, h, last, requests, totals, kept) {
  // model state
  // A local turn keeps metrics on "unloaded" for the whole engine start.
  const imageNow = imageLive(live);
  const starting = modelOp === "load" || imageNow || (busy != null && live.state === "unloaded");
  const on = !modelOp && live.queued > 0 ? "queued" : live.state;
  for (const b of strataRoot.querySelectorAll("#state-badges .st-badge")) {
    const lit = (b.dataset.s === on || b.dataset.s === live.state) && !(starting && b.dataset.s === "unloaded");
    b.classList.toggle("on", lit);
  }
  const prog = $("state-progress");
  let label = "Waiting for a request", detail = "", pct = 0;
  if (modelOp === "load" || (busy != null && live.state === "unloaded" && !imageNow)) {
    label = "Loading";
    delete prog.dataset.tone;
    detail = "The model is loading.";
  } else if (imageNow && (live.state === "unloaded" || live.state === "reading" || live.state === "generating" || live.state === "idle")) {
    label = live.state === "unloaded" ? "Loading" : "Generating image";
    delete prog.dataset.tone;
    detail = live.state === "unloaded" ? "The model is loading." : "An image is generating. It finishes on its own.";
  } else if (modelOp === "unload") {
    label = "Unloading";
    delete prog.dataset.tone;
    detail = "Freeing the GPU.";
  } else if (live.state === "reading") {
    label = "Reading prompt";
    prog.dataset.tone = "info";
    if (live.prompt_total) {
      pct = (100 * live.prompt_read) / live.prompt_total;
      detail = `${fmt(live.prompt_read)} / ${fmt(live.prompt_total)} tokens · ${fmt(pct)}%`;
    } else {
      detail = `${fmt(live.prompt_tokens)} tokens`;
    }
  } else if (live.state === "generating") {
    label = live.phase ? live.phase[0].toUpperCase() + live.phase.slice(1) : "Generating";
    delete prog.dataset.tone;
    pct = live.max_tokens ? Math.min(100, (100 * live.generated) / live.max_tokens) : 0;
    detail = `${fmt(live.generated)} tokens · ${fmt(live.tok_s, 1)} tok/s`;
  } else if (live.state === "unloaded") {
    label = "Unloaded";
    delete prog.dataset.tone;
    detail = "Load brings it back. A message does too.";
  } else if (last) {
    delete prog.dataset.tone;
    detail = `last: ${fmt(last.output_tokens)} tokens${last.decode_tok_s ? ` at ${fmt(last.decode_tok_s, 1)} tok/s` : ""}`;
  }
  $("state-label").textContent = label;
  $("state-detail").textContent = detail;
  $("state-bar").style.width = `${pct}%`;

  // the eight cards
  // Idle: not the last request's speed (one request is noisy) but the run's average from the server's totals
  // (token-weighted, the same figure the engine's DONE lines and Prometheus report). Live stays live.
  const avgDecode = totals && totals.decode_ms > 0 && totals.output_tokens > 0 ? totals.output_tokens / (totals.decode_ms / 1000) : null;
  const readTokens = totals ? totals.prompt_tokens - (totals.reused || 0) : 0;
  const avgPrefill = totals && totals.prompt_ms > 0 && readTokens > 0 ? readTokens / (totals.prompt_ms / 1000) : null;
  const speed = live.state === "generating" ? live.tok_s : avgDecode != null ? avgDecode : last ? last.decode_tok_s : null;
  setMetric("speed", speed == null ? null : fmt(speed, 1), "t/s",
            live.state === "generating" ? "Decode now" : avgDecode != null ? "Decode · run average" : last ? "Decode last request" : "Decode");
  const prefill = live.state !== "idle" ? live.prefill_tok_s_mean
                : avgPrefill != null ? avgPrefill : last && last.prompt_ms > 0 ? Math.max(0, last.prompt_tokens - (last.reused || 0)) / (last.prompt_ms / 1000) : null;
  setMetric("prefill", prefill == null ? null : fmt(prefill), "t/s",
            live.state === "reading" ? "Prefill now" : live.state === "generating" ? "Prefill this request" : avgPrefill != null ? "Prefill · run average" : last ? "Prefill last request" : "Prefill");
  spark("sp-speed", h.tok_s);
  spark("sp-prefill", h.prefill_tok_s_mean);
  if (speedWinSince !== (totals && totals.since)) { speedWin = new Map(); speedWinSince = totals && totals.since; pullSpeedWindow(); }
  for (const r of requests) if (r.id != null) speedWin.set(r.id, r);
  speedWin = keepNewest(speedWin, SPEED_KEPT);
  fillSpeedRange();
  // a model split across several cards (issue #112): the cards show their total / mean / hottest, and each card's own
  const per = (f) => (hw.gpus || []).map((g) => `GPU ${g.index} ${f(g)}`).join(" · ");
  const multi = (hw.gpus || []).length > 1;
  setMetric("gpu", hw.gpu_util == null ? null : fmt(hw.gpu_util), "%",
            multi ? per((g) => (g.util == null ? "–" : `${fmt(g.util)}%`)) : st.gpu_name || (st.gpu_note ? "not available" : ""));
  spark("sp-gpu", h.gpu_util, 100);
  setMetric("vram", hw.gpu_mem_used == null ? null : gb(hw.gpu_mem_used), hw.gpu_mem_total ? `/ ${gb(hw.gpu_mem_total, 0)} GB` : "GB",
            multi ? per((g) => (g.mem_used == null ? "–" : `${gb(g.mem_used)} GB`))
                  : eng.expert_slots ? `${fmt(eng.expert_slots)} experts cached` : (st.gpu_note ? "not available on Windows AMD yet" : ""));
  spark("sp-vram", h.gpu_mem_used, hw.gpu_mem_total);
  // #5457: a card the server cannot read (a Mac has no temperature or power without root and no PCIe link; a Windows AMD card)
  // says so, with the server's own reason, whether or not the GPU has a name
  const unread = (v) => v == null && !multi && !!st.gpu_note;
  setMetric("temp", hw.gpu_temp == null ? null : fmt(hw.gpu_temp), "°C",
            multi ? per((g) => (g.temp == null ? "–" : `${fmt(g.temp)}°`)) : unread(hw.gpu_temp) ? "not available" : "",
            unread(hw.gpu_temp) ? st.gpu_note : "");
  spark("sp-temp", h.gpu_temp, 90);
  setMetric("power", hw.gpu_power == null ? null : fmt(hw.gpu_power), "W",
            multi ? per((g) => (g.power == null ? "–" : `${fmt(g.power)} W` +
                                             (g.power_limit ? ` of ${fmt(g.power_limit)} W limit` : "")))
                  : hw.gpu_power_limit ? `of ${fmt(hw.gpu_power_limit)} W limit` : unread(hw.gpu_power) ? "not available" : "",
            unread(hw.gpu_power) ? st.gpu_note : "");
  spark("sp-power", h.gpu_power, hw.gpu_power_limit);
  // each card trains its own link: with several cards the big number is the weakest card's and the line under it
  // names every card, because one card's "Gen5 x8" said nothing about a second card trained down to x4
  // (the per-card words follow the big number's rule: the link the card trained, not the lower one it idles at)
  // a card that runs narrower than it could - capped to x8 in a x16 slot, or trained down by the board - says both,
  // because the narrow number alone reads as a link someone chose
  const link = (g) => { const v = g.pcie_gen_max || g.pcie_gen;
                        return v ? `Gen${v}${g.pcie_width ? ` x${g.pcie_width}` +
                               (g.pcie_width_max > g.pcie_width ? ` of x${g.pcie_width_max}` : "") : ""}` : "–"; };
  // the big number with several cards: the one card whose link carries the least (gpu_pcie_bottleneck); the top-level fields are card 0's
  const slow = multi && hw.gpu_pcie_bottleneck ? hw.gpu_pcie_bottleneck : null;
  const one = slow ? { gen: slow.gen, gen_max: slow.gen_max, width: slow.width, width_max: slow.width_max }
                   : { gen: hw.gpu_pcie_gen, gen_max: hw.gpu_pcie_gen_max, width: hw.gpu_pcie_width, width_max: hw.gpu_pcie_width_max };
  const gen = one.gen_max || one.gen;
  const width = one.width ? `x${one.width}` + (one.width_max > one.width ? ` of x${one.width_max}` : "") : "";
  const rx = hw.gpu_pcie_rx_mb == null ? ""
           : `${fmt(hw.gpu_pcie_rx_mb, hw.gpu_pcie_rx_mb < 10 ? 1 : 0)} MB/s`;
  setMetric("pcie", gen ? `Gen${gen}` : null, width,
            multi ? `${per(link)}${rx ? ` · ${rx} total` : ""}`
                  : rx === "" ? (unread(gen || null) ? "not available" : "") : `to GPU ${rx}` +
                  (hw.gpu_pcie_gen && gen && hw.gpu_pcie_gen < gen ? ` · idle Gen${hw.gpu_pcie_gen}` : ""),
            unread(gen || null) ? st.gpu_note : "");
  spark("sp-pcie", h.gpu_pcie_rx_mb);
  setMetric("cpu", hw.cpu == null ? null : fmt(hw.cpu), "%", st.threads ? `${st.cores ? `${st.cores} cores · ` : ""}${st.threads} threads` : "");
  spark("sp-cpu", h.cpu, 100);
  if (hw.disk_read_mb == null) {
    setMetric("disk", null, "", st.psutil ? "" : "needs psutil (setup installs it)");
  } else {
    const big = hw.disk_read_mb >= 1000;
    setMetric("disk", big ? fmt(hw.disk_read_mb / 1024, 2) : fmt(hw.disk_read_mb, hw.disk_read_mb < 10 ? 1 : 0), big ? "GB/s" : "MB/s",
              hw.disk_write_mb == null ? "" : `write ${fmt(hw.disk_write_mb, 1)} MB/s`);
  }
  spark("sp-disk", h.disk_read_mb);
  // power and temperature averages (#4968); after the cards block above so that block stays self-contained
  sampleHw(hw, !!live.state && live.state !== "idle" && live.state !== "unloaded", `${totals && totals.since}|${eng.model || ""}`);

  // the model card (#4968, from PR #4968 by noahark): which model this is (the name appears nowhere else on this tab) and the averages of
  // the server's own totals since it started. Tooltips are plain title= text, like the rest of this tab.
  $("ml-model").title = "Which model this server runs. Apps ask for it by this exact name.";
  $("mv-model").textContent = eng.model || "–";
  $("mv-model").title = eng.model || "";
  $("ms-model").textContent = [eng.max_context ? `${ctxfmt(eng.max_context)} context` : null,
                               eng.version ? `engine v${eng.version}` : null].filter(Boolean).join(" · ");
  $("ms-model").title = "The context window this model runs with, and the engine's version.";
  const avg = [];
  if (totals && totals.requests) {
    const read = totals.prompt_tokens - totals.reused;
    avg.push(["Decode avg", totals.decode_ms > 0 && totals.output_tokens ? `${fmt(totals.output_tokens / (totals.decode_ms / 1000), 1)} t/s` : "–",
              "Average answer speed since the server started: answer tokens divided by the time spent writing them. Waiting in the queue and reading the prompt are not counted."]);
    avg.push(["Prefill avg", totals.prompt_ms > 0 && read > 0 ? `${fmt(read / (totals.prompt_ms / 1000))} t/s` : "–",
              "Average prompt speed since the server started, counting only the tokens that were really read. What came from the cache is left out."]);
    avg.push(["Per request", `${fmt(totals.prompt_tokens / totals.requests)} in · ${fmt(totals.output_tokens / totals.requests, 1)} out`,
              "The average prompt and answer length of one request."]);
    avg.push(["Prompt reused", totals.prompt_tokens ? `${fmt((100 * totals.reused) / totals.prompt_tokens)}%` : "–",
              "How much of each prompt came from the engine's cache instead of being read again. High means follow-ups are fast."]);
    const t0 = new Date(totals.since * 1000).toLocaleTimeString([], {hour: "2-digit", minute: "2-digit"});
    avg.push(["Since", `${t0} · ${fmt(totals.requests)} requests`,
              "When this server began counting, and how many requests it has served. Loading or unloading the model does not reset it."]);
  }
  const modelFacts=avg.filter(([key])=>!["Decode avg","Prefill avg"].includes(key)||["reading","generating"].includes(live.state));
  $("model-facts").innerHTML = modelFacts.length
    ? modelFacts.map(([k, v, tip]) => `<span class="mf-k" title="${esc(tip)}">${esc(k)}</span><span class="mf-v">${esc(v)}</span>`).join("")
    : `<span class="mf-k mf-k--wide">Averages start with the first request.</span>`;

  // context fill (#4636): the running request in its parts, else the last one
  renderContext(live, eng, last, on);
  const cacheBytes = (eng.expert_cache_mib || 0) * 1048576;
  $("slots-text").textContent = eng.expert_slots ? `${fmt(eng.expert_slots)} · ${gb(cacheBytes)} GB` : "–";
  $("slots-bar").style.width = hw.gpu_mem_total ? `${Math.min(100, (100 * cacheBytes) / hw.gpu_mem_total)}%` : "0%";
  $("ram-text").textContent = hw.ram_total ? `${gb(hw.ram_used)} / ${gb(hw.ram_total, 0)} GB` : "–";
  const ramPct = hw.ram_total ? (100 * hw.ram_used) / hw.ram_total : 0;
  $("ram-bar").style.width = `${ramPct}%`;
  if (ramPct > 92) $("ram-progress").dataset.tone = "danger"; else delete $("ram-progress").dataset.tone;
  $("temp-text").textContent = hw.gpu_temp == null ? "–" : `${fmt(hw.gpu_temp)} °C`;
  $("temp-bar").style.width = hw.gpu_temp == null ? "0%" : `${Math.min(100, hw.gpu_temp)}%`;

  // recent requests
  const body = $("req-body");
  // #5484: the VRAM hit rate column only when a request has one (a Mac and a model wholly in VRAM have no expert cache to hit)
  const anyHit = requests.some((r) => r.hit_rate != null);
  $("req-hit").hidden = !anyHit;
  if (!requests.length) {
    body.innerHTML = `<tr><td colspan="${anyHit ? 9 : 8}" class="muted">No requests yet</td></tr>`;
  } else {
    const badge = {stop: ["", "Done"], length: ["", "Max tokens"], cancel: ["st-badge--queued", "Stopped"],
                   disconnect: ["st-badge--queued", "Closed"], error: ["st-badge--error", "Error"],
                   timeout: ["st-badge--queued", "Timeout"]};
    body.innerHTML = requests.slice(0, reqShowAll ? requests.length : 12).map((r) => {
      const [cls, text] = badge[r.finish] || ["", r.finish || "–"];
      const t = new Date(r.time * 1000).toLocaleTimeString([], {hour: "2-digit", minute: "2-digit", second: "2-digit"});
      const proj = r.projection == null ? "" : ` <span class="st-badge${r.projection ? " st-badge--reading" : ""}" title="experimental speed projection ${r.projection ? "on" : "off"}">${r.projection ? "ESP" : "stock"}</span>`;
      // #588: the VRAM share; the PCIe share (--pcie-frac) beside it when there is one
      const hit = r.hit_rate == null ? "–" : `${(r.hit_rate * 100).toFixed(1)}%` +
        (r.pcie_share ? ` <span class="muted" title="routed experts the GPU read over PCIe (--pcie-frac) or another GPU computed">+${(r.pcie_share * 100).toFixed(1)}% PCIe</span>` : "");
      // Reused tokens are not prefetched again. Match the Monitor's existing Prefill metric.
      const fresh = r.prompt_tokens == null ? null : Math.max(0, r.prompt_tokens - (r.reused || 0));
      const prefillRate = fresh > 0 && r.prompt_ms > 0 ? fresh / (r.prompt_ms / 1000) : null;
      return `<tr><td>${esc(t)}</td><td><span class="st-badge ${cls}">${esc(text)}</span>${proj}</td><td class="num">${fmt(r.prompt_tokens)}</td>
        <td class="num">${fmt(r.reused)}</td><td class="num">${fmt(r.output_tokens)}</td><td class="num">${fmt(prefillRate)}</td><td class="num">${fmt(r.decode_tok_s, 1)}</td>
        ${anyHit ? `<td class="num">${hit}</td>` : ""}<td class="num">${fmt(r.duration_s, 1)} s</td></tr>`;
    }).join("");
  }
  const all = $("req-all");
  kept = kept == null ? requests.length : kept;
  all.hidden = kept <= 12;
  all.textContent = reqShowAll ? "Show fewer" : `Show all (${kept})`;
  $("req-wrap").classList.toggle("all", reqShowAll);
  $("req-totals").textContent = renderTotals(totals);
}

function facts(el, rows) {
  el.innerHTML = rows.filter((r) => r[1] != null && r[1] !== "").map(([k, v, copy]) =>
    `<dt>${esc(k)}</dt><dd>${copy ? `<code>${esc(v)}</code><button class="st-btn st-btn--icon" data-copy="${esc(v)}" aria-label="Copy">${icon("copy")}</button>` : esc(v)}</dd>`).join("");
}
// INFO cvec=project:4-44[:singleL] | add:A-B | 0
function projectionText(c) {
  if (!c || c === "0" || c === 0) return null;
  const [mode, range, single] = String(c).split(":");
  const [a, b] = (range || "").split("-");
  return `${mode === "project" ? "Projection" : "Additive"} control vector on layers ${a}–${b}` +
         `${single ? ` (layer ${single.replace("single", "")}'s direction)` : ""}. Per chat in Sampling. Its package ` +
         "describes the vector as a refusal-direction projection; measure the speed yourself";
}
function renderAbout(eng, hw, st) {
  const kv = {int8: "8-bit", q4_0: "4-bit (Hadamard-rotated)", fp16: "16-bit"}[eng.kv] || eng.kv;
  facts($("facts-engine"), [
    ["Model", eng.model],
    ["Engine", eng.version ? `v${eng.version}` : "built from source"],
    ["Context", eng.max_context ? `${fmt(eng.max_context)} tokens` : null],
    ["KV cache", kv ? `${kv}${eng.kv_resident ? `, streamed: ${fmt(eng.kv_resident)} positions per layer in VRAM, the rest in RAM` : ", all in VRAM"}` : null],
    ["Experts in VRAM", eng.expert_slots ? `${fmt(eng.expert_slots)} (${gb((eng.expert_cache_mib || 0) * 1048576)} GB)` : null],
    // #5080: the MTP line only when the MTP is the drafter (eng.drafting, strata_control/drafting.py engine_info; an engine too old to say had only the MTP)
    ["Speculation", eng.spec && (eng.drafting == null || eng.drafting === "mtp") ? `MTP drafts up to ${Math.max(0, (eng.mtp_max || eng.spec) - 1)} tokens${eng.lookup ? ", prompt lookup on" : ""}` : null],
    ["Images", eng.images ? "on" : "off"],
    ["Experimental speed projection", projectionText(eng.cvec)],
  ]);
  facts($("facts-hw"), [
    // #5457: the server's reason for the readings it lacks is shown beside a named GPU too (a Mac always has a name)
    ["GPU", st.gpu_name ? `${st.gpu_name}${hw.gpu_mem_total ? `, ${gb(hw.gpu_mem_total, 0)} GB` : ""}${st.gpu_note ? ` · ${st.gpu_note}` : ""}` : (st.gpu_note || "not readable (NVML)")],
    ["CPU", st.cpu_name ? `${st.cpu_name}${st.threads ? `, ${st.threads} threads` : ""}` : null],
    ["RAM", hw.ram_total ? `${gb(hw.ram_total, 0)} GB` : null],
  ]);
  const base = modelApi.replace(/\/v1$/, "");
  facts($("facts-api"), [
    ["OpenAI base URL", `${base}/v1`, true],
    ["Anthropic base URL", base, true],
    ["Model name", eng.model, true],
  ]);
}
strataRoot.addEventListener("click", (e) => {
  const b = e.target.closest("[data-copy]");
  if (b) copyText(b.dataset.copy, b);
});
$("req-all").addEventListener("click", () => { reqShowAll = !reqShowAll; if (lastMetrics) render(lastMetrics); });

// ------------------------------------------------------------------ MCP servers (GET /mcp)
// Tools from the MCP servers in the run config: the chat offers them to the model (opt-in per request,
// "strata_mcp": true, which only this page sends); the Monitor lists the servers and what they offer.
let mcpInfo = {servers: [], tools: 0}, mcpRetry = null;
async function loadMcp() {
  try {
    const r = await fetch("mcp", {headers: headers()});
    if (!r.ok) return;
    mcpInfo = await r.json();
  } catch (e) { return; /* an older server: no MCP */ }
  renderMcp();
  clearTimeout(mcpRetry);                          // right after the start, servers may still be starting (npx downloads)
  if ((mcpInfo.servers || []).some((s) => s.status === "starting")) mcpRetry = setTimeout(loadMcp, 3000);
}
const MCP_STATE = {ready: ["st-badge--generating", "Connected"], starting: ["st-badge--reading", "Starting"],
                   failed: ["st-badge--error", "Failed"], stopped: ["st-badge--queued", "Stopped"], idle: ["", "Waiting"]};
function renderMcp() {
  const servers = mcpInfo.servers || [];
  $("mcp-card").hidden = !servers.length;
  $("mcp-row").hidden = !servers.length;
  const ready = servers.filter((s) => s.status === "ready" || s.status === "stopped");
  $("mcp-sum").textContent = servers.length ? `${fmt(mcpInfo.tools)} tools · ${ready.length} of ${servers.length} servers connected` : "";
  $("mcp-row-sub").textContent = mcpInfo.tools ? `${fmt(mcpInfo.tools)} tools from ${ready.map((s) => s.name).join(", ")}; the model calls them when it decides to`
                                               : "no server is connected yet (see the Monitor)";
  $("mcp-list").innerHTML = servers.map((s) => {
    const [cls, text] = MCP_STATE[s.status] || ["", s.status];
    const info = s.info && s.info.name ? ` · ${s.info.name}${s.info.version ? ` ${s.info.version}` : ""}` : "";
    return `<div class="mcp-server"><div class="mcp-server__head"><span class="st-badge ${cls}">${esc(text)}</span>` +
      `<strong>${esc(s.name)}</strong><span class="muted small">${esc(s.transport)} · ${fmt(s.tools.length)} tools${esc(info)}</span></div>` +
      (s.error ? `<div class="msg-error">${esc(s.error)}</div>` : "") +
      (s.tools.length ? `<div class="mcp-server__tools">${s.tools.map((t) => `<span class="chip" title="${esc(t.description || "")}">${esc(t.tool)}</span>`).join("")}</div>` : "") +
      `</div>`;
  }).join("");
}

// ------------------------------------------------------------------ Model settings (GET / POST /config, #564)
// A few documented keys of the run config (strata-<model>.json), for every client, from the next start on.  The
// server lists them, checks every value and keeps every other key of the file as it is.
let cfgKeys = [];
async function loadConfig() {
  let r;
  try { r = await fetch("config", {headers: headers()}); } catch (e) { return; }
  if (!r.ok) { $("cfg-card").hidden = true; return; }       // no run config, an older server, or no key yet
  const c = await r.json();
  cfgKeys = c.keys || [];
  $("cfg-file").textContent = c.file || "";
  $("cfg-form").innerHTML = cfgKeys.map((k, i) => {
    const id = `cfg-${i}`, v = k.value;
    let input;
    if (k.kind === "bool" || k.kind === "enum") {
      const opts = k.kind === "bool" ? [["true", "on"], ["false", "off"]] : k.choices.map((x) => [x, x]);
      const cur = v == null ? "" : String(v);
      input = `<select class="st-input" id="${id}"><option value=""${cur === "" ? " selected" : ""}>default</option>` +
        opts.map(([val, text]) => `<option value="${esc(val)}"${cur === val ? " selected" : ""}>${esc(text)}</option>`).join("") + `</select>`;
    } else {
      const text = v == null ? "" : Array.isArray(v) ? v.join(", ") : String(v);
      input = `<input class="st-input" id="${id}" ${k.kind === "number" ? 'type="number" step="any" min="0"' : 'type="text"'} ` +
        `value="${esc(text)}" placeholder="default" autocomplete="off">`;
    }
    return `<label for="${id}" title="${esc(k.help)}">${esc(k.help)}<code>${esc(k.key)}</code></label>${input}`;
  }).join("");
  $("cfg-card").hidden = false;
}
function configValue(k, el) {
  const s = el.value.trim();
  if (s === "") return null;
  if (k.kind === "bool") return s === "true";
  if (k.kind === "number") return Number(s);
  return s;                                         // enum, or names (the server splits them at commas)
}
$("cfg-save").addEventListener("click", async () => {
  const set = {};
  cfgKeys.forEach((k, i) => {
    const v = configValue(k, $(`cfg-${i}`));
    const old = Array.isArray(k.value) ? k.value.join(", ") : k.value;
    if (JSON.stringify(v) !== JSON.stringify(old ?? null)) set[k.key] = v;
  });
  if (!Object.keys(set).length) { $("cfg-msg").textContent = "Nothing changed."; return; }
  try {
    const r = await fetch("config", {method: "POST", headers: headers(true), body: JSON.stringify({set})});
    const b = await r.json();
    if (!r.ok) throw new Error((b.error || {}).message || `HTTP ${r.status}`);
    $("cfg-msg").textContent = b.changed.length
      ? `Saved (${b.changed.join(", ")}); the earlier file is ${b.file}.bak. Start the model again to use it.` : "Nothing changed.";
    loadConfig();
  } catch (e) {
    $("cfg-msg").textContent = "";
    toast("error", "Not saved", String(e.message || e), 6000);
  }
});

// ------------------------------------------------------------------ Markdown (escaped first, then formatted)
function inline(s) {
  const codes = [];
  s = s.replace(/`([^`\n]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = esc(s)
    .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*([^*\n]+)\*(?![*\w])/g, "$1<em>$2</em>")
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code class="inline">${esc(codes[+i])}</code>`);
}
// An ```svg or ```html block that is complete gets a Preview button (serve/web/preview.js): the block's own code in a sandboxed
// frame, built when it is first opened and again when the theme changes. The state lives on the box (data-preview), so it
// resets if the answer is rebuilt. A page (html) can also be run WITH scripts, after a warning, one block at a time.
function pageTheme() {
  const root = strataRoot;
  return {dark: root.dataset.theme === "dark", ink: getComputedStyle(root).getPropertyValue("--st-ink").trim()};
}
function fillPreview(fr, scripts, blank) {
  const box = fr.closest(".st-code");
  const doc = blank ? null : StrataPreview.previewDoc(fr.dataset.lang, box.querySelector("pre").textContent, scripts, pageTheme(), window);
  const nf = StrataPreview.makeFrame(doc, {scripts, title: fr.title, lang: fr.dataset.lang});
  fr.replaceWith(nf);
  box.classList.toggle("st-code--run", !!(doc && scripts));
  const rb = box.querySelector("[data-preview-scripts]");
  if (rb) {
    rb.setAttribute("aria-pressed", String(!!(doc && scripts)));
    rb.setAttribute("aria-label", doc && scripts ? tr("preview.stopScripts", "Stop scripts") : tr("preview.runScripts", "Run scripts"));
  }
}
function refreshPreviews() { for (const fr of strataRoot.querySelectorAll("iframe[data-opened]")) fillPreview(fr, fr.dataset.scripts === "1"); }
function codeBlock(lang, code, complete) {
  const ok = complete && StrataPreview.canPreview(lang || "", code);
  const kind = ok ? StrataPreview.kindOf(lang) : null;
  const label = kind === "svg" ? tr("preview.showSvg", "Preview the picture") : tr("preview.showPage", "Preview the page");
  const head = `<div class="st-code__head"><span>${esc(lang || tr("code.label", "code"))}</span><span class="st-code__btns">` +
    (kind === "page" ? `<button class="st-btn st-btn--icon" data-preview-scripts aria-label="${esc(tr("preview.runScripts", "Run scripts"))}" aria-pressed="false" title="${esc(tr("preview.runScripts", "Run scripts"))}">${icon("warning")}</button>` : "") +
    (ok ? `<button class="st-btn st-btn--icon" data-preview-toggle data-preview-label="${esc(label)}" aria-label="${esc(label)}" title="${esc(label)}" aria-pressed="false">${icon("image")}</button>` : "") +
    `<button class="st-btn st-btn--icon" data-code-copy aria-label="${esc(tr("code.copy", "Copy code"))}">${icon("copy")}</button></span></div>`;
  const prev = ok ? `<div class="st-code__preview"><iframe sandbox="" title="${esc(kind === "svg" ? tr("preview.titleSvg", "Picture preview") : tr("preview.titlePage", "Page preview"))}" data-lang="${esc(lang)}"></iframe></div>` : "";
  return `<div class="st-code">${head}<pre><code>${esc(code)}</code></pre>${prev}</div>`;
}
function blocks(text) {
  const out = [], lines = text.split("\n");
  let para = [], list = null;
  const flushPara = () => { if (para.length) out.push(`<p>${para.map(inline).join("<br>")}</p>`); para = []; };
  const flushList = () => { if (list) out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join("")}</${list.tag}>`); list = null; };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    let m;
    if (!l.trim()) { flushPara(); flushList(); continue; }
    if ((m = l.match(/^(#{1,6})\s+(.*)$/))) { flushPara(); flushList(); out.push(`<${m[1].length <= 2 ? "h3" : "h4"}>${inline(m[2])}</${m[1].length <= 2 ? "h3" : "h4"}>`); continue; }
    if (/^\s*([-*_])\s*\1\s*\1[\s\1]*$/.test(l)) { flushPara(); flushList(); out.push("<hr>"); continue; }
    if ((m = l.match(/^>\s?(.*)$/))) { flushPara(); flushList(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); continue; }
    if (/^\s*\|.*\|\s*$/.test(l) && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
      flushPara(); flushList();
      const cells = (row) => row.trim().replace(/^\||\|$/g, "").split("|").map((c) => inline(c.trim()));
      let html = `<table><thead><tr>${cells(l).map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>`;
      i += 2;
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) html += `<tr>${cells(lines[i++]).map((c) => `<td>${c}</td>`).join("")}</tr>`;
      i--;
      out.push(html + "</tbody></table>");
      continue;
    }
    if ((m = l.match(/^\s*(?:[-*+]|(\d+)[.)])\s+(.*)$/))) {
      flushPara();
      const tag = m[1] ? "ol" : "ul";
      if (!list || list.tag !== tag) { flushList(); list = {tag, items: []}; }
      list.items.push(m[2]);
      continue;
    }
    if (list && /^\s{2,}\S/.test(l)) { list.items[list.items.length - 1] += " " + l.trim(); continue; }
    flushList();
    para.push(l);
  }
  flushPara(); flushList();
  return out.join("");
}
function markdown(text) {
  let html = "", rest = text;
  for (;;) {
    const m = rest.match(/(^|\n)```([^\n`]*)\n/);
    if (!m) { html += blocks(rest); break; }
    html += blocks(rest.slice(0, m.index));
    rest = rest.slice(m.index + m[0].length);
    const end = rest.match(/(^|\n)```[ \t]*(\n|$)/);
    if (!end) { html += codeBlock(m[2].trim(), rest, false); break; }  // still streaming: no preview of a half-written block
    html += codeBlock(m[2].trim(), rest.slice(0, end.index), true);
    rest = rest.slice(end.index + end[0].length);
  }
  return html;
}

// ------------------------------------------------------------------ Chat
// The sampling shown until the user changes it is the model card's thinking set. Untouched, the page sends NO sampling
// fields: the server picks the card's set for the request's thinking state (thinking 1.0 / 0.95 / 20, not thinking
// 0.7 / 0.8 / 20 with a presence penalty). Before 0.1.45 the page sent 0.6 itself; a stored 0.6 with the other two
// values untouched counts as "not set" too.
const DEFAULTS = {thinking: "high", temperature: 1.0, top_p: 0.95, top_k: 20, max: "", seed: "", show: true, esp: true, mcp: true, math: false,
                  chatList: false, chatEdit: false, whileBusy: "wait"};
const OLD_DEFAULT_TEMPERATURE = 0.6;
function samplingUntouched(s) {
  const t = +s.temperature;
  return (t === DEFAULTS.temperature || t === OLD_DEFAULT_TEMPERATURE) && +s.top_p === DEFAULTS.top_p && +s.top_k === DEFAULTS.top_k;
}
let settings = {...DEFAULTS, ...store.get("sampling", {})};
if (samplingUntouched(settings)) settings.temperature = DEFAULTS.temperature;
let messages = store.get("chat", []);   // the open chat's messages (chats-ui.js: with the saved-chats list on, also that chat's own)
let attachments = [];                 // {name, url}
let busy = null;                      // {controller, msg, cut, cutAfterTool}
let pending = null;                   // a message parked while an answer is written: {text, images, files, mode}
function timeStr(t) { return new Date(t).toLocaleTimeString([], {hour: "2-digit", minute: "2-digit"}); }

function msgEl(m, i) {
  const el = document.createElement("div");
  el.className = `st-msg st-msg--${m.role}`;
  el.dataset.i = i;
  if (m.role === "user") {
    if (m.files && m.files.length) {
      const wrap = document.createElement("div");
      wrap.className = "msg-images";
      for (const f of m.files) {
        const c = document.createElement("span");
        c.className = "chip";
        c.innerHTML = icon("attach", "st-icon st-icon--sm");
        c.append(f.name);
        wrap.appendChild(c);
      }
      el.appendChild(wrap);
    }
    if (m.images && m.images.length) {
      const wrap = document.createElement("div");
      wrap.className = "msg-images";
      for (const im of m.images) {
        const shownSrc = im.url || (StrataHistory.validThumb(im.thumb) ? im.thumb : "");   // a stored preview only when it is one this page makes
        if (shownSrc) { const img = document.createElement("img"); img.src = shownSrc; img.alt = im.name || tr("chat.image", "image"); wrap.appendChild(img); }  // the session keeps the original, a reloaded chat shows the small preview
        else { const c = document.createElement("span"); c.className = "chip"; c.innerHTML = icon("image", "st-icon st-icon--sm"); c.append(im.name || tr("chat.image", "image")); wrap.appendChild(c); }
      }
      el.appendChild(wrap);
    }
    const b = document.createElement("div");
    b.className = "st-bubble";
    b.textContent = m.text;
    el.appendChild(b);
    const meta = document.createElement("div");
    meta.className = "st-msg__meta";
    meta.textContent = `${tr("chat.you", "You")} · ${timeStr(m.time)}`;
    el.appendChild(meta);
  } else {
    el.innerHTML = `<details class="st-collapse think" hidden><summary>${icon("thinking", "st-icon st-icon--sm")}<span class="think-title"></span>` +
      `${icon("chevron", "st-icon st-icon--sm st-chev")}</summary><div class="st-collapse__body thinking"></div></details>` +
      `<div class="st-bubble"></div><div class="st-msg__meta"><span class="meta-text"></span>` +
      `<button class="st-btn st-btn--secondary msg-finish" type="button" data-msg-finish hidden ` +
      `title="${esc(tr("chat.finishFromThinkingTitle", "Write an answer from what the model worked out before you stopped it. It doesn't think any further."))}">` +
      `${esc(tr("chat.finishFromThinking", "Answer from this thinking"))}</button>` +
      `<button class="st-btn st-btn--icon" data-msg-copy aria-label="${esc(tr("chat.copyAnswer", "Copy the answer"))}" title="${esc(tr("chat.copy", "Copy"))}">${icon("copy")}</button></div>`;
    updateAssistant(el, m, false);
  }
  const actions = msgActions(m, i);                 // edit / regenerate / rewind (chats-ui.js), when switched on
  if (actions) el.appendChild(actions);
  return el;
}
// One MCP tool call in the answer: a compact block (name, state, a one-line preview) that opens to the arguments and
// the result as the model read it.  Its body is built only while open: a result can be 20,000 characters.
const TOOL_STATE = {writing: ["st-badge--reading", () => tr("tool.writing", "Writing")], running: ["st-badge--generating", () => tr("tool.running", "Running")],
                    done: ["", () => tr("tool.done", "Done")], error: ["st-badge--error", () => tr("tool.error", "Error")],
                    skipped: ["st-badge--queued", () => tr("tool.skipped", "Not run")]};
function toolHtml(t, k) {
  const [cls, labelOf] = TOOL_STATE[t.state] || ["", () => t.state];
  const label = labelOf();
  const args = t.arguments == null ? "" : JSON.stringify(t.arguments, null, 2);
  const preview = t.result != null ? t.result : args.replace(/\s+/g, " ");
  let body = "";
  if (t.open) {
    body = `<div class="tool-call__label">${esc(tr("tool.arguments", "Arguments"))}</div><pre class="tool-call__pre">${esc(args || tr("tool.beingWritten", "(being written)"))}</pre>`;
    if (t.result != null) {
      body += `<div class="tool-call__label">${esc(t.ok ? tr("tool.result", "Result") : tr("tool.error", "Error"))}${t.chars ? ` · ${esc(tr("tool.chars", "{n} characters", {n: fmt(t.chars)}))}` : ""}` +
              `${t.truncated ? esc(tr("tool.cut", ", cut for the model")) : ""}</div><pre class="tool-call__pre">${esc(t.result)}</pre>`;
    }
  }
  return `<details class="st-collapse tool-call" data-tool="${k}" data-state="${esc(t.state)}"${t.open ? " open" : ""}>` +
    `<summary>${icon("tool", "st-icon st-icon--sm")}<span class="tool-call__name" title="${esc(t.name || "")}">${esc(t.tool || t.name || "tool")}</span>` +
    (t.server ? `<span class="muted small">${esc(t.server)}</span>` : "") +
    `<span class="tool-call__preview muted">${esc(preview.slice(0, 200))}</span>` +
    `<span class="st-badge ${cls}">${esc(label)}</span>${t.ms != null && t.state !== "skipped" ? `<span class="muted small">${fmt(t.ms / 1000, 1)} s</span>` : ""}` +
    `${icon("chevron", "st-icon st-icon--sm st-chev")}</summary><div class="st-collapse__body">${body}</div></details>`;
}
// Raster tool results are same-origin cached files; credentials stay in request headers.
const mediaBlobs = new Map();
let mediaEpoch = 0;
function clearToolMedia() {
  mediaEpoch++;
  for (const pending of mediaBlobs.values()) pending.then((url) => URL.revokeObjectURL(url), () => {});
  mediaBlobs.clear();
}
window.addEventListener("pagehide", clearToolMedia);
window.addEventListener("pageshow", (event) => { if (event.persisted) hydrateToolImages(strataRoot); });
function safeToolMedia(url) { return typeof url === "string" && /^tool-media\/[0-9a-f]{64}\.(png|jpg|webp)$/.test(url); }
function toolImages(t) {
  return (t.images || []).filter((im) => safeToolMedia(im.url)).map((im) =>
    `<figure class="tool-image"><img data-tool-image="${esc(im.url)}" alt="Tool image" loading="lazy">` +
    `<figcaption><a class="st-btn" data-tool-download="${esc(im.url)}" download="${esc(im.name || "generated-image.png")}">Download image</a></figcaption></figure>`).join("");
}
function hydrateToolImages(root) {
  root.querySelectorAll("[data-tool-image]").forEach((img) => {
    const url = img.dataset.toolImage, epoch = mediaEpoch;
    if (!safeToolMedia(url)) return;
    if (!mediaBlobs.has(url)) mediaBlobs.set(url, fetch(url, {headers: headers()}).then((r) => {
      if (!r.ok) throw new Error("Image unavailable");
      return r.blob();
    }).then((b) => URL.createObjectURL(b)).catch((e) => {if (epoch === mediaEpoch) mediaBlobs.delete(url); throw e;}));
    mediaBlobs.get(url).then((blob) => {
      if (epoch !== mediaEpoch || !img.isConnected) return;
      img.src = blob;
      const a = img.closest("figure").querySelector("[data-tool-download]");
      a.href = blob;
    }).catch(() => { img.alt = "Image unavailable; try refreshing"; });
  });
}
// the answer's text with the tool blocks where the model called them
// math (opt-in, serve/web/math.js): formulas become placeholders before the Markdown runs and are drawn after it
function answerMarkdown(text) {
  return settings.math ? StrataMath.markdown(text, markdown) : markdown(text);
}
function answerHtml(m) {
  if (!m.tools || !m.tools.length) return answerMarkdown(m.text || "");
  let html = "", pos = 0;
  m.tools.forEach((t, k) => {
    const at = Math.min(Math.max(t.at || 0, pos), m.text.length);
    if (at > pos) html += answerMarkdown(m.text.slice(pos, at));
    pos = at;
    html += toolHtml(t, k) + toolImages(t);
  });
  return html + answerMarkdown(m.text.slice(pos));
}
// a tool event from the stream (the `strata_mcp` field of a chunk)
function onTool(m, x) {
  if (x.event === "limit") { m.limit = x.max_rounds; return; }
  m.tools = m.tools || [];
  let t = m.tools.find((y) => y.id === x.id);
  if (!t) { t = {id: x.id, name: x.name, at: m.text.length, rat: m.reasoning.length, state: "writing"}; m.tools.push(t); }
  if (x.event === "call") {
    Object.assign(t, {name: x.name, server: x.server, tool: x.tool, arguments: x.arguments, round: x.round, state: "running"});
  } else if (x.event === "result") {
    Object.assign(t, {result: x.text, ok: x.ok, chars: x.chars, truncated: x.truncated, ms: x.ms, images: x.images || [], vision: x.vision === true,
                      state: x.skipped ? "skipped" : x.ok ? "done" : "error"});
  }
}
function updateAssistant(el, m, streaming) {
  const det = el.querySelector("details.think");
  if (m.reasoning) {
    det.hidden = false;
    const thinkingNow = streaming && !m.text && !m.fromThinking;   // finishing a stopped reply thinks no further (#5508)
    el.querySelector(".think-title").textContent = thinkingNow ? tr("think.now", "Thinking…") :
      m.thinkSecs != null ? tr("think.for", "Thought for {s} s", {s: fmt(m.thinkSecs, 1)}) : tr("think.done", "Thoughts");
    const body = el.querySelector(".thinking");
    if (det.open || thinkingNow) body.textContent = m.reasoning;
    else body.dataset.pending = "1";
    // open while it streams (if wanted), closed once the answer starts - unless the user toggled it themselves
    if (thinkingNow && settings.show && !det.dataset.touched && !det.open) { det._auto = true; det.open = true; }
    if (!thinkingNow && det.open && !det.dataset.touched) { det._auto = true; det.open = false; }
  }
  const bubble = el.querySelector(".st-bubble");
  if (m.error) {
    bubble.innerHTML = `<div class="msg-error"></div>`;
    bubble.firstChild.textContent = m.error;
  } else if (!m.text && streaming && !(m.tools && m.tools.length)) {
    bubble.innerHTML = m.reasoning ? `<span class="muted cursor">Writing</span>` : `<span class="cursor"></span>`;
  } else {
    bubble.innerHTML = answerHtml(m);
    hydrateToolImages(bubble);
    if (settings.math) StrataMath.hydrate(bubble);
    if (streaming) bubble.classList.add("cursor"); else bubble.classList.remove("cursor");
  }
  el.querySelector(".meta-text").textContent = m.meta || (streaming ? "" : m.stopped ? tr("chat.stopped", "Stopped") : "");
  el.querySelector("[data-msg-copy]").hidden = streaming || !m.text;
  const finish = el.querySelector("[data-msg-finish]");
  if (finish) finish.hidden = streaming || !canFinishFromThinking(m);
}
function renderChat() {
  const chat = $("chat");
  chat.querySelectorAll(".st-msg").forEach((e) => e.remove());
  $("chat-empty").hidden = messages.length > 0;
  messages.forEach((m, i) => chat.appendChild(msgEl(m, i)));
  renderSidebar();
  renderParent();
  renderUndoBar();
  scrollDown(true);
}
// Follow the answer while the reader has not left (#4014). Asking "am I within 120 px of the bottom?" on every frame pulled
// the view back after every wheel notch (a notch is about 100 px), so scrolling up during a long answer only worked by
// dragging the scrollbar. Now the reader's own input lets go (wheel up, a finger or a key moving up, the scrollbar), and a
// scroll back to the bottom follows again.
let stickToBottom = true, lastReaderInput = 0;
const FOLLOW_SLACK = 24, FAR_AWAY = 400, INPUT_WINDOW_MS = 400;
function followAfterScroll(distance, wasFollowing, msSinceInput) {
  if (distance <= FOLLOW_SLACK) return true;
  if (msSinceInput <= INPUT_WINDOW_MS || distance > FAR_AWAY) return false;
  return wasFollowing;
}
function scrollDown(force) {
  const s = $("chat-scroll");
  if (force) stickToBottom = true;
  if (stickToBottom) s.scrollTop = s.scrollHeight;
}
(function watchReader() {
  const s = $("chat-scroll");
  const touch = () => { lastReaderInput = Date.now(); };
  s.addEventListener("wheel", (e) => { touch(); if (e.deltaY < 0 && s.scrollTop > 0) stickToBottom = false; }, {passive: true});
  s.addEventListener("touchmove", touch, {passive: true});
  s.addEventListener("pointerdown", touch, {passive: true});
  s.addEventListener("keydown", (e) => {
    touch();
    if (["PageUp", "ArrowUp", "Home"].includes(e.key) && e.target === s && s.scrollTop > 0) stickToBottom = false;
  });
  s.addEventListener("scroll", () => {
    stickToBottom = followAfterScroll(s.scrollHeight - s.scrollTop - s.clientHeight, stickToBottom, Date.now() - lastReaderInput);
  }, {passive: true});
})();

$("chat").addEventListener("click", (e) => {
  const cc = e.target.closest("[data-code-copy]");
  if (cc) { copyText(cc.closest(".st-code").querySelector("pre").textContent, cc); return; }
  // an svg/html block: flip between its code and its sandboxed preview. Closing the preview also turns scripts off.
  const pv = e.target.closest("[data-preview-toggle]");
  if (pv) {
    const box = pv.closest(".st-code");
    const on = box.dataset.preview === "true";
    if (on) delete box.dataset.preview; else box.dataset.preview = "true";
    pv.setAttribute("aria-pressed", String(!on));
    pv.setAttribute("aria-label", on ? pv.dataset.previewLabel : tr("preview.showCode", "Show the code"));
    const fr = box.querySelector("iframe");
    if (on) fillPreview(fr, false, true);
    else if (!fr.dataset.opened) fillPreview(fr, false);
    return;
  }
  const rs = e.target.closest("[data-preview-scripts]");
  if (rs) {
    const fr = rs.closest(".st-code").querySelector("iframe");
    const run = fr.dataset.scripts !== "1";
    if (run && !confirm(tr("preview.confirm", "Run this code with scripts?\n\nIt runs in your browser, cut off from this chat and from the network, but it can still freeze the tab, and it is code the model wrote.\n\nOnly this block, and only until you close the preview."))) return;
    fillPreview(fr, run);
    return;
  }
  const mc = e.target.closest("[data-msg-copy]");
  if (mc) { const i = +mc.closest(".st-msg").dataset.i; copyText(messages[i].text, mc); return; }
  const mf = e.target.closest("[data-msg-finish]");
  if (mf) { const m = messages[+mf.closest(".st-msg").dataset.i]; if (m) finishFromThinking(m); return; }
  // a tool block: its open state lives in the message (the answer is rebuilt while it streams), so the click sets it
  const sum = e.target.closest(".tool-call > summary");
  if (sum) {
    e.preventDefault();
    const el = sum.closest(".st-msg"), m = messages[+el.dataset.i], t = m && m.tools && m.tools[+sum.parentElement.dataset.tool];
    if (!t) return;
    t.open = !t.open;
    updateAssistant(el, m, !!busy && busy.msg === m);
  }
});
$("chat").addEventListener("toggle", (e) => {
  const d = e.target;
  if (d.tagName !== "DETAILS" || !d.classList.contains("think")) return;
  if (d._auto) { d._auto = false; return; }          // our own open/close, not the user's
  d.dataset.touched = "1";
  const body = d.querySelector(".thinking");
  if (d.open && body.dataset.pending) { body.textContent = messages[+d.closest(".st-msg").dataset.i].reasoning; delete body.dataset.pending; }
}, true);

function apiMessages() {
  const out = [];
  for (const m of messages) {
    if (m.role === "user") {
      const imgs = (m.images || []).filter((i) => i.url);
      const text = userText(m);
      out.push({role: "user", content: imgs.length ? [{type: "text", text},
        ...imgs.map((i) => ({type: "image_url", image_url: {url: i.url}}))] : text});
    } else if (!(busy && busy.msg === m)) {            // the answer being asked for now is not history yet
      out.push(...assistantMessages(m));
    }
  }
  return out;
}
// An answer that used MCP tools goes back as the model wrote it: per round the text before the calls, the calls and
// their results (as the model read them), then the rest - so the next question can build on what the tools found.
function assistantMessages(m) {
  const ran = (m.tools || []).filter((t) => t.round != null && t.result != null && t.state !== "skipped");
  // #1392: a turn with no answer text (only reasoning, a stop before the first content token, or an error) still goes
  // back as an assistant turn, so the history keeps alternating and a reasoning model sees that it already answered.
  // The server leaves such a turn out of the prompt itself (serve/frontend.py, #843); reasoning_content rides along.
  if (!ran.length) {
    const msg = {role: "assistant", content: m.text || ""};
    if (!m.text && m.reasoning) msg.reasoning_content = m.reasoning;
    return [msg];
  }
  const out = [];
  let pos = 0;
  for (const r of [...new Set(ran.map((t) => t.round))]) {
    const calls = ran.filter((t) => t.round === r);
    const at = Math.min(Math.max(pos, calls[0].at || 0), m.text.length);
    out.push({role: "assistant", content: m.text.slice(pos, at).trim(),
              tool_calls: calls.map((t) => ({id: t.id, type: "function", function: {name: t.name, arguments: JSON.stringify(t.arguments || {})}}))});
    for (const t of calls) {
      const pictures = t.vision ? (t.images || []).filter((im) => safeToolMedia(im.url)) : [];
      const content = pictures.length ? [{type: "text", text: t.result}, ...pictures.map((im) =>
        ({type: "image_url", image_url: {url: "strata-tool-media:" + im.url.split("/").pop()}}))] : t.result;
      out.push({role: "tool", tool_call_id: t.id, content});
    }
    pos = at;
  }
  const rest = m.text.slice(pos).trim();
  if (rest) out.push({role: "assistant", content: rest});
  return out;
}

function busyHint() {
  const mode = settings.whileBusy;
  return mode === "queue" ? tr("composer.hintQueue", "Enter sends when the answer is done")
       : mode === "interject" ? tr("composer.hintInterject", "Enter stops the answer here and sends now") : "";
}
// While an answer is written, Send is off ("wait", as always) or parks the message ("queue", "interject": Chat settings)
const parksWhileBusy = () => settings.whileBusy === "queue" || settings.whileBusy === "interject";
function setBusy(on) {
  $("stop-btn").hidden = !on;
  $("send-btn").disabled = (on && !parksWhileBusy()) || !!panel;
  $("input").disabled = !!panel;
  $("composer-hint").textContent = panel ? tr("composer.finishOpen", "Save or cancel what is open above to continue")
                                         : on ? busyHint() : tr("composer.newline", "Shift+Enter: new line");
  if (settings.chatEdit) syncActions();                 // the buttons follow the state: none under the answer being written
  $("s-list").disabled = $("s-edit").disabled = !!busy || !!panel;      // they change the messages on the screen
  renderUndoBar();
  renderPending();
}

// A message sent while an answer is being written (#4004). "queue": it waits and goes when the answer is done. "interject": the
// answer stops where it is (what is written stays, marked interrupted) and the message goes at once; if a tool is running, the
// tool finishes first. Only one message waits. Off by default: with "wait" the page does nothing, as before.
function park(p, own) {
  if (!parksWhileBusy()) return;
  if (pending) { toast("warn", tr("pending.one", "A message is already waiting"), tr("pending.oneText", "Take it back or wait until it is sent.")); return; }
  pending = {...p, mode: settings.whileBusy};
  if (own) { attachments = []; renderAttachments(); $("input").value = ""; autosize(); }
  if (pending.mode === "interject") requestCut();
  setBusy(!!busy);
}
function requestCut() {
  if (!busy || busy.cut) return;
  if ((busy.msg.tools || []).some((t) => t.state === "running")) { busy.cutAfterTool = true; return; }   // let the tool finish
  busy.cut = true;
  busy.controller.abort();
}
function renderPending() {
  let el = $("pending");
  if (!pending) { if (el) el.remove(); return; }
  if (!el) {
    el = node("div", "pending");
    el.id = "pending";
    el.setAttribute("role", "status");
    el.innerHTML = "<span class=\"pending__text\"></span><span class=\"pending__actions\"><button type=\"button\" class=\"st-btn st-btn--secondary\" data-pending-now></button>" +
      "<button type=\"button\" class=\"st-btn st-btn--secondary\" data-pending-back></button></span>";
    el.querySelector("[data-pending-now]").onclick = pendingNow;
    el.querySelector("[data-pending-back]").onclick = releasePending;
    $("composer").before(el);
  }
  const quote = (pending.text || (pending.files[0] || pending.images[0] || {}).name || "").replace(/\s+/g, " ").slice(0, 70);
  const text = !busy ? tr("pending.ready", "Not sent yet: “{text}”", {text: quote})
    : pending.mode === "queue" ? tr("pending.queued", "Sends when this answer is done: “{text}”", {text: quote})
    : busy.cutAfterTool ? tr("pending.afterTool", "Waiting for the tool to finish, then sending: “{text}”", {text: quote})
    : tr("pending.cutting", "Stopping the answer, then sending: “{text}”", {text: quote});
  el.querySelector(".pending__text").textContent = text;
  const now = el.querySelector("[data-pending-now]");
  now.textContent = busy ? tr("pending.sendNow", "Send now") : tr("pending.send", "Send");
  now.hidden = !!busy && pending.mode === "interject";            // already on its way
  el.querySelector("[data-pending-back]").textContent = tr("pending.takeBack", "Take back");
}
function pendingNow() {
  if (!pending) return;
  if (busy) { pending.mode = "interject"; requestCut(); setBusy(true); return; }
  const p = pending;
  pending = null;
  setBusy(false);
  send(p);
}
// the waiting message goes back into the message box (a chat switch or a new chat must not lose it)
function releasePending() {
  if (!pending) return;
  const p = pending;
  pending = null;
  if (!$("input").value.trim()) $("input").value = p.text;
  else $("input").value = `${p.text}\n\n${$("input").value}`;
  attachments = [...p.images, ...p.files, ...attachments];
  renderAttachments(); autosize();
  setBusy(!!busy);
}
// after an answer: an interrupted one sends an interjection, a finished one sends a queued message
function settlePending(cut, finished) {
  if (!pending) return;
  if ((pending.mode === "interject" && cut) || (pending.mode === "queue" && finished)) {
    const p = pending;
    pending = null;
    setBusy(false);
    send(p);
  }
}

// the message box (or a parked message, `payload`) becomes a user turn and a reply is asked for
async function send(payload) {
  const own = !payload;
  const p = payload || {text: $("input").value.trim(), images: attachments.filter((a) => a.kind !== "file"),
                        files: attachments.filter((a) => a.kind === "file")};
  if (!p.text && !p.images.length && !p.files.length) return;
  if (panel) return;                                  // something is open above (an edit): finish it first
  if (busy) { park(p, own); return; }
  clearUndo();
  messages.push({role: "user", text: p.text, images: p.images, files: p.files, time: Date.now()});
  if (own) {
    attachments = [];
    renderAttachments();
    $("input").value = "";
    autosize();
  }
  return generateReply();
}
// #5508: Stop stays a plain stop. When it left thinking but no answer, the reply offers "Answer from this thinking": one new request,
// with thinking off, that hands the model what it worked out and asks for the answer only (history.js finishTurn).
const canFinishFromThinking = (m) => StrataHistory.canFinishFromThinking(messages, m, !!busy);
const finishMessages = (m) => [...apiMessages(), StrataHistory.finishTurn(m.reasoning)];
function finishFromThinking(m) {
  if (!canFinishFromThinking(m)) return;
  clearUndo();
  return generateReply({into: m});
}
// an answer for the messages as they are: the last one is a user turn (opts.into: the stopped reply to finish, see finishFromThinking)
async function generateReply(opts = {}) {
  const finishing = !!opts.into;
  const m = opts.into || {role: "assistant", text: "", reasoning: "", time: Date.now()};
  if (finishing) { delete m.stopped; delete m.meta; m.fromThinking = true; }
  else messages.push(m);
  renderChat();
  const el = $("chat").lastElementChild;
  const controller = new AbortController();
  busy = {controller, msg: m, cut: false, cutAfterTool: false};
  setBusy(true);
  paintLive();

  const body = {model: health.model, messages: finishing ? finishMessages(m) : apiMessages(), stream: true,
                reasoning_effort: finishing ? "none" : settings.thinking};
  if (!finishing) body.reasoning_effort = thinkingForFamily(settings.thinking);
  if (!(settings.temperature > 0)) {
    body.temperature = 0;
  } else if (!samplingUntouched(settings)) {
    Object.assign(body, {temperature: +settings.temperature, top_p: +settings.top_p, top_k: +settings.top_k});
  }
  if (settings.seed) body.seed = +settings.seed;
  if (settings.max) body.max_tokens = +settings.max;
  if (finishing) {                                     // low and fixed: the answer is read off what was worked out (#5508)
    body.temperature = 0.2;
    delete body.top_p; delete body.top_k;
  }
  if (projectionLoaded()) body.experimental_speed_projection = !!settings.esp;
  if (settings.mcp !== false && mcpInfo.tools > 0) body.strata_mcp = true;   // this server may run MCP tools for it

  let firstAt = null, thinkStart = null, usage = null, frame = 0;
  const paint = () => { frame = 0; updateAssistant(el, m, true); scrollDown(); };
  try {
    const r = await fetch("v1/chat/completions", {method: "POST", headers: headers(true), body: JSON.stringify(body),
                                                   signal: controller.signal});
    if (!r.ok) {
      let msg = `HTTP ${r.status}`;
      try { msg = (await r.json()).error.message || msg; } catch (e) { /* not json */ }
      if (r.status === 401) msg = tr("toast.keyNeeded", "This server needs an API key: add it under About > Settings.") + " " + keyFrom();
      throw new Error(msg);
    }
    const reader = r.body.getReader(), dec = new TextDecoder();
    let buf = "";
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      buf += dec.decode(value, {stream: true});
      let nl;
      while ((nl = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, nl).trim();
        buf = buf.slice(nl + 1);
        if (!line.startsWith("data:")) continue;              // ": keep-alive" comments while a long prompt is read
        const data = line.slice(5).trim();
        if (data === "[DONE]") continue;
        let j;
        try { j = JSON.parse(data); } catch (e) { continue; }
        if (j.error) throw new Error(j.error.message || tr("toast.engineError", "the engine reported an error"));
        if (j.usage) usage = j.usage;
        if (j.strata_mcp) {
          onTool(m, j.strata_mcp);
          // an interjection waited for a running tool: it has its result now, so the answer can stop
          if (busy.cutAfterTool && !busy.cut && !(m.tools || []).some((t) => t.state === "running")) { busy.cut = true; controller.abort(); }
        }
        const d = (j.choices && j.choices[0] && j.choices[0].delta) || {};
        const lastTool = m.tools && m.tools.length ? m.tools[m.tools.length - 1] : null;   // a new round after a tool
        if (d.reasoning_content) {
          if (!firstAt) firstAt = performance.now();
          if (!thinkStart) thinkStart = performance.now();
          if (lastTool && m.reasoning && lastTool.rat === m.reasoning.length) m.reasoning += "\n\n";
          m.reasoning += d.reasoning_content;
        }
        if (d.content) {
          if (!firstAt) firstAt = performance.now();
          if (thinkStart && m.thinkSecs == null) m.thinkSecs = (performance.now() - thinkStart) / 1000;
          if (lastTool && m.text && lastTool.at === m.text.length) m.text += "\n\n";
          m.text += d.content;
        }
        if (!frame) frame = requestAnimationFrame(paint);
      }
    }
  } catch (e) {
    if (e.name === "AbortError") m.stopped = true;
    else { m.error = e.message || String(e); toast("error", tr("toast.requestFailed", "The request failed"), m.error, 6000); }
  }
  const cut = busy.cut;                                      // an interjection ended it: kept as written, marked interrupted
  if (cut) m.interrupted = true;
  if (thinkStart && m.thinkSecs == null) m.thinkSecs = (performance.now() - thinkStart) / 1000;
  const n = usage ? usage.completion_tokens : null;
  const ended = cut ? tr("chat.interruptedLower", "interrupted") : tr("chat.stoppedLower", "stopped");
  if (n && firstAt) {
    const secs = (performance.now() - firstAt) / 1000;
    m.meta = tr("chat.tokens", {one: "{n} token", other: "{n} tokens"}, {n: fmt(n), count: n}) + (secs > 0.25 ? ` · ${fmt(n / secs, 1)} tok/s` : "") + (m.stopped ? ` · ${ended}` : "") +
             (projectionLoaded() ? (settings.esp ? ` · ${tr("chat.projectionOn", "projection on")}` : ` · ${tr("chat.projectionOff", "projection off")}`) : "");
  } else if (m.stopped) {
    m.meta = cut ? tr("chat.interrupted", "Interrupted") : tr("chat.stopped", "Stopped");
  }
  for (const t of m.tools || []) if (t.state === "writing" || t.state === "running") { t.state = "skipped"; t.ms = null; }
  const ran = (m.tools || []).filter((t) => t.state === "done" || t.state === "error").length;
  if (ran) m.meta = `${m.meta ? `${m.meta} · ` : ""}${tr("chat.toolCalls", {one: "{n} tool call", other: "{n} tool calls"}, {n: ran})}`;
  if (m.limit) m.meta = `${m.meta || ""} · ${tr("chat.toolLimit", "stopped at the limit of {n} tool rounds (mcp.max_rounds)", {n: m.limit})}`;
  if (m.fromThinking) m.meta = `${m.meta ? `${m.meta} · ` : ""}${tr("chat.fromStoppedThinking", "answer from the stopped thinking")}`;
  busy = null;
  setBusy(false);
  paintLive();
  if (frame) cancelAnimationFrame(frame);
  updateAssistant(el, m, false);
  saveChat();
  scrollDown();
  settlePending(cut, !m.stopped && !m.error);
}

$("composer").onsubmit = (e) => { e.preventDefault(); send(); };
$("stop-btn").onclick = () => { if (busy) busy.controller.abort(); };
const composerIme = StrataIme.watch($("input"));    // the Enter that commits an IME conversion does not send (#5071; Safari)
$("input").addEventListener("keydown", (e) => {
  if (composerIme(e)) return;
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
});
function autosize() { const t = $("input"); t.style.height = "auto"; t.style.height = `${Math.min(t.scrollHeight, innerHeight * 0.4)}px`; }
$("input").addEventListener("input", autosize);

// one chat, as before: New chat clears it, with an Undo (with the saved-chats list on, its own New chat button does this job)
$("new-btn").onclick = () => {
  if (busy) { stillWriting(); return; }
  if (panel) { closePanel(); }
  clearUndo();
  releasePending();
  if (!messages.length) return;
  const backup = messages;
  clearToolMedia();
  messages = [];
  saveChat();
  renderChat();
  toast("info", tr("chat.newToast", "New chat"), tr("chat.clearedToast", "The last one was cleared."), 6000, {label: tr("undo", "Undo"), run: () => {
    if (busy || messages.length) return;                         // a new question since: the cleared chat is not put back over it
    messages = backup; saveChat(); renderChat();
  }});
};
$("export-btn").onclick = () => {
  if (!messages.length) { toast("info", tr("export.nothing", "Nothing to save yet")); return; }
  const tools = (m) => (m.tools || []).filter((t) => t.result != null).map((t) =>
    `<details><summary>Tool ${t.server ? `${t.server} / ` : ""}${t.tool || t.name}${t.ok ? "" : " (error)"}</summary>\n\n` +
    `\`\`\`json\n${JSON.stringify(t.arguments || {}, null, 2)}\n\`\`\`\n\n\`\`\`\n${t.result}\n\`\`\`\n\n</details>\n\n`).join("");
  const md = messages.map((m) => m.role === "user" ? `## You\n\n${m.text}\n` :
    `## ${health.model}\n\n${m.reasoning ? `<details><summary>Thinking</summary>\n\n${m.reasoning}\n\n</details>\n\n` : ""}${tools(m)}${m.text || m.error || ""}\n`).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([md], {type: "text/markdown"}));
  a.download = `strata-chat-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.md`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};

// pictures and text files: the attach button, dropping them on the chat, or pasting a picture (issue #30)
const TEXT_EXT = /\.(txt|md|markdown|rst|tex|py|pyi|ipynb|js|mjs|cjs|ts|tsx|jsx|vue|svelte|json|jsonl|csv|tsv|log|ya?ml|toml|ini|cfg|conf|env|xml|html?|css|scss|less|c|cc|cpp|cxx|h|hh|hpp|cu|cuh|rs|go|java|kt|kts|swift|rb|php|pl|lua|r|jl|scala|sql|sh|bash|zsh|fish|ps1|psm1|bat|cmd|diff|patch|gradle|cmake|mk|dockerfile|gitignore|proto|graphql)$/i;
const MAX_TEXT_FILE = 512 * 1024;
function isTextFile(f) {
  return f.type.startsWith("text/") || /json|xml|javascript|yaml|toml|x-sh|x-python/.test(f.type) ||
         TEXT_EXT.test(f.name) || /(^|[\\/])(makefile|dockerfile|readme|license)$/i.test(f.name);
}
// a small preview kept next to the name: the full data URL would fill the browser's store, the thumbnail does not. The rule is in
// history.js (StrataHistory.makeThumb, #5998 review): it never rejects and nothing waits for it, so a picture the browser cannot draw keeps its original.
const thumbDeps = {makeImage: () => new Image(), makeCanvas: () => document.createElement("canvas")};

function addFiles(files) {
  for (const f of files) {
    if (f.type.startsWith("image/")) {
      if (!health.images) { toast("warn", tr("file.picturesOff", "Pictures are off"), tr("file.picturesOffText", "This model can't read pictures. You can still attach text files.")); continue; }
      if (f.size > 20e6) { toast("warn", tr("file.pictureBig", "Picture too large"), tr("file.pictureBigText", "{name} is over 20 MB.", {name: f.name})); continue; }
      const r = new FileReader();
      r.onload = () => {
        const url = r.result;
        // the original goes in at once; the preview is added to the same entry when it is ready (a message sent before that keeps none)
        const entry = {kind: "image", name: f.name || tr("file.pasted", "pasted image"), url};
        attachments.push(entry);
        renderAttachments();
        StrataHistory.makeThumb(url, thumbDeps).then((thumb) => { if (thumb) entry.thumb = thumb; });
      };
      r.readAsDataURL(f);
      continue;
    }
    if (!isTextFile(f)) { toast("warn", tr("file.notText", "Not a text file"), health.images ? tr("file.notTextPictures", "{name}: attach text files (code, notes, logs, data) or pictures.", {name: f.name})
                                                              : tr("file.notTextOnly", "{name}: attach text files (code, notes, logs, data).", {name: f.name})); continue; }
    if (f.size > MAX_TEXT_FILE) { toast("warn", tr("file.big", "File too large"), tr("file.bigText", "{name} is over 512 KB.", {name: f.name})); continue; }
    const r = new FileReader();
    r.onload = () => {
      const text = String(r.result);
      if (text.includes("\u0000")) { toast("warn", tr("file.notText", "Not a text file"), tr("file.binaryText", "{name} looks like a binary file.", {name: f.name})); return; }
      attachments.push({kind: "file", name: f.name, text});
      renderAttachments();
    };
    r.readAsText(f);
  }
}
// a file's text in the message, fenced with more backticks than it contains itself
function fileBlock(f) {
  const longest = Math.max(2, ...(f.text.match(/`+/g) || []).map((s) => s.length));
  const fence = "`".repeat(longest + 1);
  return `File: ${f.name}\n${fence}\n${f.text}\n${fence}`;
}
function userText(m) {
  const files = (m.files || []).filter((f) => f.text != null);
  return [m.text, ...files.map(fileBlock)].filter((s) => s).join("\n\n");
}
function renderAttachments() {
  const box = $("attachments");
  box.hidden = !attachments.length;
  box.innerHTML = "";
  attachments.forEach((a, i) => {
    const c = document.createElement("span");
    c.className = "chip";
    c.innerHTML = icon(a.kind === "file" ? "attach" : "image", "st-icon st-icon--sm");
    c.append(a.name);
    const x = document.createElement("button");
    x.type = "button"; x.className = "st-btn st-btn--icon"; x.setAttribute("aria-label", tr("file.remove", "Remove"));
    x.innerHTML = icon("trash");
    x.onclick = () => { attachments.splice(i, 1); renderAttachments(); };
    c.appendChild(x);
    box.appendChild(c);
  });
}
$("attach-btn").onclick = () => $("file").click();
// drop files on the chat or the message box
for (const id of ["chat", "composer"]) {
  const el = $(id);
  el.addEventListener("dragover", (e) => {
    if (![...(e.dataTransfer || {}).types || []].includes("Files")) return;
    e.preventDefault();
    $("composer").classList.add("dragging");
  });
  el.addEventListener("dragleave", () => $("composer").classList.remove("dragging"));
  el.addEventListener("drop", (e) => {
    $("composer").classList.remove("dragging");
    if (!e.dataTransfer || !e.dataTransfer.files.length) return;
    e.preventDefault();
    addFiles(e.dataTransfer.files);
    $("input").focus();
  });
}
$("file").onchange = () => { addFiles($("file").files); $("file").value = ""; };
$("input").addEventListener("paste", (e) => {
  if (!health.images) return;
  const files = [...(e.clipboardData || {}).files || []].filter((f) => f.type.startsWith("image/"));
  if (files.length) { e.preventDefault(); addFiles(files); }
});

// ------------------------------------------------------------------ the chat settings drawer
function openDrawer(open) {
  $("drawer").dataset.open = String(open);
  $("drawer").setAttribute("aria-hidden", String(!open));
  $("scrim").hidden = !open;
  if (open) { loadDrawer(); loadShared(); loadMcp(); }
}
const checked = (id) => $(id).getAttribute("aria-checked") === "true";
const segValue = (id) => { const b = [...$(id).children].find((x) => x.getAttribute("aria-checked") === "true"); return b ? b.dataset.v : null; };
function loadDrawer(s = settings) {
  syncThinkingUI();
  const curThink = thinkingForFamily(s.thinking);
  for (const b of $("s-thinking").children) b.setAttribute("aria-checked", String(b.dataset.v === curThink));
  $("s-temp").value = s.temperature; $("s-topp").value = s.top_p; $("s-topk").value = s.top_k;
  $("s-max").value = s.max; $("s-seed").value = s.seed;
  $("s-math").setAttribute("aria-checked", String(!!s.math));
  $("s-show").setAttribute("aria-checked", String(!!s.show));
  $("s-esp").setAttribute("aria-checked", String(s.esp !== false));
  $("esp-row").hidden = !projectionLoaded();
  $("s-mcp").setAttribute("aria-checked", String(s.mcp !== false));
  $("s-share").setAttribute("aria-checked", String(sharedOn));
  $("s-list").setAttribute("aria-checked", String(!!s.chatList));
  $("s-edit").setAttribute("aria-checked", String(!!s.chatEdit));
  for (const b of $("s-busy").children) b.setAttribute("aria-checked", String(b.dataset.v === (s.whileBusy || "wait")));
  outputs();
}
// "Use for other apps too": the server keeps these settings as every client's defaults (GET/POST /settings)
let sharedOn = false;
async function loadShared() {
  try {
    const r = await fetch("settings", {headers: headers()});
    if (r.ok) sharedOn = !!(await r.json()).shared;
  } catch (e) { /* an older server: the switch just stays off */ }
  $("s-share").setAttribute("aria-checked", String(sharedOn));
}
function sharedDefaults(s) {
  const fam = typeof health !== "undefined" && health ? health.family : null;
  const eff = fam === "hy4"
    ? (s.thinking === "none" || s.thinking === "no_think" || s.thinking === "off" ? "none"
       : (s.thinking === "max" || s.thinking === "xhigh") ? "max" : "high")
    : (s.thinking === "max" ? "high" : s.thinking);
  const d = {reasoning_effort: eff};
  if (!(+s.temperature > 0)) d.temperature = 0;
  else if (!samplingUntouched(s)) Object.assign(d, {temperature: +s.temperature, top_p: +s.top_p, top_k: +s.top_k});
  if (s.seed) d.seed = +s.seed;
  if (s.max) d.max_tokens = +s.max;
  if (projectionLoaded()) d.experimental_speed_projection = s.esp !== false;
  return d;
}
async function saveShared(on, s) {
  const r = await fetch("settings", {method: "POST", headers: headers(true),
                                      body: JSON.stringify({defaults: on ? sharedDefaults(s) : null})});
  if (!r.ok) {
    let msg = `HTTP ${r.status}`;
    try { msg = (await r.json()).error.message || msg; } catch (e) { /* not json */ }
    throw new Error(msg);
  }
  sharedOn = !!(await r.json()).shared;
}
// the engine was started with the experimental-speed-projection control vector (INFO cvec=...)
function projectionLoaded() {
  const c = lastMetrics && lastMetrics.engine ? lastMetrics.engine.cvec : 0;
  return !!c && c !== "0";
}
function outputs() {
  const t = +$("s-temp").value;
  $("o-temp").textContent = t === 0 ? tr("drawer.greedy", "0 · greedy") : t.toFixed(2);
  $("o-topp").textContent = (+$("s-topp").value).toFixed(2);
  $("o-topk").textContent = $("s-topk").value;
  const sel = segValue("s-thinking");
  $("o-thinking").textContent = sel ? {none: tr("drawer.thinkNone", "answers right away"), low: tr("drawer.thinkLow", "short"),
    medium: tr("drawer.thinkMedium", "medium"), high: tr("drawer.thinkHigh", "thorough (default)"),
    max: tr("drawer.thinkMax", "maximum")}[sel] : "";
  const busyMode = segValue("s-busy");
  $("o-busy").textContent = {wait: tr("drawer.busyWaitNote", "Send is off until the answer is done, as before."),
    queue: tr("drawer.busyQueueNote", "Your message waits and goes as soon as the answer is done."),
    interject: tr("drawer.busyInterjectNote", "The answer stops where it is (what is written stays) and your message goes at once. A tool that is running finishes first.")}[busyMode] || "";
  for (const id of ["s-topp", "s-topk"]) $(id).disabled = t === 0;
}
for (const b of $("s-thinking").children) b.onclick = () => { for (const x of $("s-thinking").children) x.setAttribute("aria-checked", String(x === b)); outputs(); };
for (const b of $("s-busy").children) b.onclick = () => { for (const x of $("s-busy").children) x.setAttribute("aria-checked", String(x === b)); outputs(); };
for (const id of ["s-temp", "s-topp", "s-topk"]) $(id).oninput = outputs;
for (const id of ["s-math", "s-show", "s-esp", "s-mcp", "s-share", "s-list", "s-edit"]) {
  $(id).onclick = () => $(id).setAttribute("aria-checked", String($(id).getAttribute("aria-checked") !== "true"));
}
$("s-reset").onclick = () => loadDrawer(DEFAULTS);
$("s-apply").onclick = async () => {
  const prev = settings;
  // the list and the edit controls change the messages on the screen: not while an answer is written or something is open
  const locked = !!busy || !!panel;
  settings = {thinking: segValue("s-thinking") || "high", temperature: +$("s-temp").value, top_p: +$("s-topp").value,
              top_k: +$("s-topk").value, max: $("s-max").value.trim(), seed: $("s-seed").value.trim(),
              math: checked("s-math"), show: checked("s-show"), esp: checked("s-esp"), mcp: checked("s-mcp"),
              chatList: locked ? !!prev.chatList : checked("s-list"), chatEdit: locked ? !!prev.chatEdit : checked("s-edit"),
              whileBusy: segValue("s-busy") || "wait"};
  store.set("sampling", settings);
  StrataMath.reset();                                  // math on or off: every answer is drawn again
  if (settings.chatList !== !!prev.chatList) await setChatList(settings.chatList, true);
  if (settings.chatEdit !== !!prev.chatEdit) { clearUndo(); syncActions(); }
  if (settings.whileBusy === "wait" && pending) releasePending();    // "wait" parks nothing: a waiting message goes back to the box
  setBusy(!!busy);
  for (const el of $("chat").querySelectorAll(".st-msg--assistant")) {
    const m = messages[+el.dataset.i];
    updateAssistant(el, m, !!busy && busy.msg === m);  // the element send() holds stays the same while an answer streams
  }
  const share = checked("s-share");
  openDrawer(false);
  if (share || sharedOn) {
    try {
      await saveShared(share, settings);
      toast("success", tr("drawer.saved", "Chat settings saved"), share ? tr("drawer.savedShared", "Other apps (omp, API clients) use these settings from their next request.")
                                                                         : tr("drawer.savedOwn", "Other apps use their own settings again."));
    } catch (e) {
      toast("error", tr("drawer.savedHere", "Saved here, but not for other apps"), e.message, 6000);
    }
    return;
  }
  toast("success", tr("drawer.saved", "Chat settings saved"), settings.temperature === 0 ? tr("drawer.savedGreedy", "Greedy: the same question gives the same answer.") : "");
};
$("sampling-btn").onclick = () => openDrawer(true);
$("drawer-close").onclick = () => openDrawer(false);
$("scrim").onclick = () => openDrawer(false);
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && $("drawer").dataset.open === "true") openDrawer(false); });

// ------------------------------------------------------------------ language (serve/web/i18n.js)
// The user's own choice, kept in this browser: English until they pick another. /?lang=de shows one for this visit only.
const urlLang = new URLSearchParams(location.search).get("lang");
$("lang").innerHTML = StrataI18n.LANGUAGES.map(([code, name]) => `<option value="${esc(code)}">${esc(name)}</option>`).join("");
function showLanguage() {
  $("lang").value = StrataI18n.lang;
  renderEmptyChat();
  setSidebar(sidebarOpen, false);
  outputs();
  renderChat();
  setBusy(!!busy);
  if (lastMetrics) render(lastMetrics);
}
$("lang").onchange = async () => {
  store.set("lang", $("lang").value);
  await StrataI18n.setLanguage($("lang").value);
  showLanguage();
};

// ------------------------------------------------------------------ start
async function start() {
  await StrataI18n.setLanguage(urlLang || store.get("lang", "zh"));
  $("lang").value = StrataI18n.lang;
  renderEmptyChat();
  initChats();
  if (settings.chatList) await setChatList(true, false);       // the saved-chats list is read before the first draw
  setBusy(false);
  renderChat();
  // /?q=... fills the question in and focuses the box; it is never sent from the address (#4221): any page can link here,
  // and a send would go out with the API key and the MCP tools saved in this browser. The person presses Send.
  const startQuestion = null;
  if (startQuestion) {

    $("input").value = startQuestion;
    autosize();
  }
  loadHealth().then(loadMcp);
  nativeReady=true; if(!strataRoot.hidden)showTab(desiredTab);
  if (startQuestion && tab === "chat") $("input").focus();
  poll();
  requestAnimationFrame(fitHeader);
}
start();

// ------------------------------------------------------------------ images (POST /v1/images/generations)
$("img-form").onsubmit = async (ev) => {
  ev.preventDefault();
  const prompt = $("img-prompt").value.trim();
  if (!prompt) return;
  const body = {prompt, size: $("img-size").value, response_format: "b64_json"};
  if ($("img-seed").value !== "") body.seed = Number($("img-seed").value);
  imageBusy = true;
  $("img-go").disabled = true;
  paintLive();
  const t0 = performance.now();
  $("img-hint").textContent = "Generating\u2026 (a minute or more on a small GPU)";
  try {
    const r = await fetch("v1/images/generations", {method: "POST", headers: headers(true), body: JSON.stringify(body)});
    const j = await r.json();
    if (!r.ok) throw new Error((j.error && j.error.message) || r.statusText);
    for (const d of j.data) {
      const fig = document.createElement("figure");
      const img = document.createElement("img");
      img.src = "data:image/png;base64," + d.b64_json;
      img.alt = prompt;
      const cap = document.createElement("figcaption");
      cap.textContent = `${j.size}, seed ${d.seed}, ${((performance.now() - t0) / 1000).toFixed(0)} s: ${prompt}`;
      fig.append(img, cap);
      $("img-results").prepend(fig);
    }
    $("img-hint").textContent = "Done. Right-click an image to save it.";
  } catch (e) {
    $("img-hint").textContent = "";
    toast("error", "No image", String(e.message || e), 8000);
  } finally {
    imageBusy = false;
    $("img-go").disabled = false;
    paintLive();
  }
};

    // Native metrics stay authoritative while Strata is reachable; the independent
    // host collector covers the same machine metrics during model downtime.
    let hostSnapshot=null;
    function initializeMonitor(){
      const grid=$("metrics");
      const labels={model:"模型",speed:"推理速度",gpu:"GPU 使用率",vram:"显存",temp:"GPU 温度",power:"GPU 功耗",pcie:"PCIe",cpu:"CPU 使用率",disk:"磁盘读取"};
      for(const [id,label] of Object.entries(labels)){
        const el=$("ml-"+id);
        if(el){const glyph=el.querySelector("svg");el.replaceChildren(glyph,document.createTextNode(label));}
      }
      for(const [id,label,iconName] of [["host-ram","内存使用率","memory"],["host-disk","系统盘占用","disk"],["host-network","网络接收","link"]]){
        const card=document.createElement("div");card.className="st-card metric-card";
        card.innerHTML=`<div class="st-metric"><span class="st-metric__label" id="ml-${id}">${icon(iconName,"st-icon st-icon--sm")}${label}</span><span id="mv-${id}" class="st-metric__value">–</span><span id="ms-${id}" class="st-metric__sub"></span><div class="st-progress" id="progress-${id}"><div class="st-progress__bar"></div></div></div>`;
        grid.append(card);
      }
      // One visible card per hardware metric, in a single native grid.
      for(const key of ["cpu","gpu","vram","host-ram","temp","power","speed","pcie","model","disk","host-disk","host-network"]){
        grid.append($("ml-"+key).closest(".metric-card"));
      }
      $("progress-host-network").hidden=true;
      for(const key of ["cpu","gpu","temp"]){
        const sub=document.createElement("span");sub.className="st-metric__sub node-host-extra";sub.id="host-extra-"+key;
        $("ms-"+key).after(sub);
      }
    }
    function hostProgress(key,percent){
      $("progress-"+key).firstElementChild.style.width=Math.max(0,Math.min(100,Number(percent)||0))+"%";
    }
    function updateUnifiedHost(data){
      hostSnapshot=data;
      const cpu=data.cpu||{},gpu=data.gpu?.[0]||{},ram=data.ram||{},storage=data.disks?.find(d=>d.system||d.path==="/")||{},network=data.network||{};
      const bytes=n=>Number.isFinite(n)?(n/2**30).toFixed(1)+" GiB":"—";
      const netRate=n=>Number.isFinite(n)?n>=1048576?(n/1048576).toFixed(1)+" MiB/s":(n/1024).toFixed(1)+" KiB/s":"—";
      setMetric("host-ram",Number.isFinite(ram.percent)?Math.round(ram.percent):null,"%",bytes(ram.used)+" / "+bytes(ram.total));
      setMetric("host-disk",Number.isFinite(storage.percent)?Math.round(storage.percent):null,"%",bytes(storage.free)+" 可用 / "+bytes(storage.total));
      setMetric("host-network",netRate(network.rx),"","发送 "+netRate(network.tx));
      $("host-extra-cpu").textContent=[Number.isFinite(cpu.temp)?Math.round(cpu.temp)+" °C":null,Number.isFinite(cpu.load?.[0])?"1 分钟负载 "+cpu.load[0].toFixed(2):null].filter(Boolean).join(" · ");
      $("host-extra-gpu").textContent=[gpu.driver?"驱动 "+gpu.driver:null,gpu.state||null].filter(Boolean).join(" · ");
      $("host-extra-temp").textContent=Number.isFinite(gpu.fan)?"风扇 "+gpu.fan+"%":"";
      hostProgress("host-ram",ram.percent);hostProgress("host-disk",storage.percent);
      const offline=data.services?.model!=="active"||metricsFailures>=3||!lastMetrics;
      $("aw-unified-source").textContent=offline?"主机遥测 · 等待推理服务":"主机遥测 + Strata 实时数据";
      if(offline)fillHostFallback(data);
      if(!cfg.strataEnabled){
        fillHostFallback(data);
        const ready=data.model?.online===true;
        $("state-label").textContent=ready?"本地模型 API 在线":"本地模型 API 未运行";
        $("state-detail").textContent=ready?(data.model.ids||[]).join(" · "):"主机监控继续运行";
        $("aw-unified-source").textContent="主机遥测 · 通用模型模式";
      }
    }
    function fillHostFallback(data){
      const cpu=data.cpu||{},gpu=data.gpu?.[0]||{},history=data.history||{};
      const percent=x=>Number.isFinite(x)?Math.round(x):null;
      setMetric("cpu",percent(cpu.percent),"%",(data.host?.cores||"—")+" 核 · "+(data.host?.threads||"—")+" 线程");
      setMetric("gpu",percent(gpu.utilization),"%",gpu.name||"主机遥测");
      setMetric("temp",percent(gpu.temperature),"°C","主机遥测");
      setMetric("power",Number.isFinite(gpu.power)?gpu.power.toFixed(1):null,"W","主机遥测");
      setMetric("vram",Number.isFinite(gpu.memoryUsedMiB)?(gpu.memoryUsedMiB/1024).toFixed(1):null,
        Number.isFinite(gpu.memoryTotalMiB)?" / "+(gpu.memoryTotalMiB/1024).toFixed(1)+" GiB":"GiB","主机遥测");
      if(history.cpu)spark("sp-cpu",history.cpu.map(x=>x[1]),100);
      if(history.gpu)spark("sp-gpu",history.gpu.map(x=>x[1]),100);
      if(history.vram&&gpu.memoryTotalMiB>0)spark("sp-vram",history.vram.map(x=>100*x[1]/(gpu.memoryTotalMiB*1048576)),100);
      spark("sp-temp",[],100);spark("sp-power",[],0);
      for(const key of ["temp","power"])$("sr-"+key).textContent="";
      if(data.services?.model!=="active"||metricsFailures>=3){
        $("state-label").textContent="推理服务暂不可用 · 主机监控继续更新";
        $("state-detail").textContent="";
        $("state-bar").style.width="0%";
        for(const key of ["speed","prefill","pcie","disk"])setMetric(key,null,"","等待推理服务");
        $("mv-model").textContent="—";$("ms-model").textContent="推理服务未连接";
        $("model-facts").replaceChildren();
        for(const id of ["sp-speed","sp-prefill","sp-pcie","sp-disk"])spark(id,[],0);
        $("sr-speed").textContent="";$("sr-prefill").textContent="";
      }
    }

    initializeMonitor();
    return {
      host: updateUnifiedHost,
      show(name){desiredTab=name;if(nativeReady){if(tab!==name)openDrawer(false);showTab(name);}},
      hide(){openDrawer(false);StrataExperts.stop();},
      theme(t){setTheme(t,false);},
      refresh(){loadHealth().then(loadMcp);}
    };
  }

  const nativeMarkup={"views": "<main>\n<!-- ============================ Chat ============================ -->\n<section aria-labelledby=\"tab-btn-chat\" class=\"view view--chat\" id=\"view-chat\" role=\"tabpanel\">\n<!-- the chats kept in this browser (Chat settings > Chats): the open one is the chat on the right -->\n<aside aria-label=\"Chats\" class=\"chat-sidebar\" data-i18n-label=\"sidebar.title\" data-open=\"true\" hidden=\"\" id=\"sidebar\">\n<div class=\"sidebar-head\">\n<button aria-expanded=\"true\" aria-label=\"Collapse the chat list\" class=\"st-btn st-btn--icon\" id=\"sidebar-toggle\" title=\"Collapse the chat list\" type=\"button\">\n<svg class=\"st-icon\"><use href=\"/api/workstation/strata/ui/web/sprite.svg#i-chevron\"></use></svg></button>\n<span class=\"card-title sidebar-title\" data-i18n=\"sidebar.title\">Chats</span>\n<button aria-label=\"New chat\" class=\"st-btn st-btn--icon\" data-i18n-label=\"chat.new\" data-i18n-title=\"chat.new\" id=\"sidebar-new\" title=\"New chat\" type=\"button\">\n<svg class=\"st-icon\"><use href=\"/api/workstation/strata/ui/web/sprite.svg#i-new-chat\"></use></svg></button>\n<button aria-label=\"Bring back a saved chat\" class=\"st-btn st-btn--icon\" data-i18n-label=\"sidebar.import\" data-i18n-title=\"sidebar.import\" id=\"sidebar-import\" title=\"Bring back a saved chat\" type=\"button\">\n<svg class=\"st-icon\"><use href=\"/api/workstation/strata/ui/web/sprite.svg#i-download\"></use></svg></button>\n<input accept=\".md,.markdown,.txt\" hidden=\"\" id=\"sidebar-import-file\" multiple=\"\" type=\"file\"/>\n</div>\n<input aria-label=\"Search chats\" autocomplete=\"off\" class=\"st-input sidebar-search\" data-i18n-label=\"sidebar.search\" data-i18n-placeholder=\"sidebar.search\" id=\"sidebar-search\" placeholder=\"Search chats\" type=\"search\"/>\n<div class=\"sidebar-list\" id=\"sidebar-list\"></div>\n<p class=\"muted small sidebar-foot\" id=\"sidebar-foot\"></p>\n</aside>\n<div class=\"chat-main\">\n<div class=\"chat-parent\" hidden=\"\" id=\"chat-parent\"></div>\n<div class=\"chat-scroll\" id=\"chat-scroll\">\n<div class=\"chat\" id=\"chat\">\n<div class=\"chat-empty\" id=\"chat-empty\">\n<div class=\"chat-empty__title\" data-i18n=\"chat.empty\">Ask anything</div>\n<div class=\"chat-empty__sub\" id=\"chat-empty-sub\">The model runs on this PC. Nothing leaves it.</div>\n</div>\n</div>\n</div>\n<div class=\"composer-wrap\">\n<form class=\"st-composer\" id=\"composer\">\n<div class=\"attachments\" hidden=\"\" id=\"attachments\"></div>\n<textarea aria-label=\"Message\" data-i18n-label=\"composer.message\" data-i18n-placeholder=\"composer.placeholder\" id=\"input\" placeholder=\"Ask anything…\" rows=\"2\"></textarea>\n<div class=\"st-composer__bar\">\n<button aria-label=\"Attach a file\" class=\"st-btn st-btn--icon\" data-i18n-label=\"composer.attachLabel\" id=\"attach-btn\" title=\"Attach a text file (or drop it here)\" type=\"button\">\n<svg class=\"st-icon\"><use href=\"/api/workstation/strata/ui/web/sprite.svg#i-attach\"></use></svg></button>\n<input hidden=\"\" id=\"file\" multiple=\"\" type=\"file\"/>\n<button aria-label=\"New chat\" class=\"st-btn st-btn--icon\" data-i18n-label=\"chat.new\" data-i18n-title=\"chat.new\" id=\"new-btn\" title=\"New chat\" type=\"button\">\n<svg class=\"st-icon\"><use href=\"/api/workstation/strata/ui/web/sprite.svg#i-new-chat\"></use></svg></button>\n<button aria-label=\"Save this chat\" class=\"st-btn st-btn--icon\" data-i18n-label=\"composer.saveLabel\" data-i18n-title=\"composer.save\" id=\"export-btn\" title=\"Save this chat as Markdown\" type=\"button\">\n<svg class=\"st-icon\"><use href=\"/api/workstation/strata/ui/web/sprite.svg#i-download\"></use></svg></button>\n<button aria-label=\"Chat settings\" class=\"st-btn st-btn--secondary chat-settings-button\" data-i18n-label=\"drawer.title\" data-i18n-title=\"drawer.title\" id=\"sampling-btn\" title=\"Chat settings\" type=\"button\">\n<svg class=\"st-icon st-icon--sm\"><use href=\"/api/workstation/strata/ui/web/sprite.svg#i-settings\"></use></svg>\n<span class=\"chat-settings-label\" data-i18n=\"drawer.title\">Chat settings</span><span aria-hidden=\"true\" class=\"chat-settings-short\" data-i18n=\"drawer.short\">Settings</span></button>\n<span class=\"spacer\"></span>\n<span class=\"composer-hint\" id=\"composer-hint\"></span>\n<button class=\"st-btn st-btn--secondary\" hidden=\"\" id=\"stop-btn\" type=\"button\">\n<svg class=\"st-icon st-icon--sm\"><use href=\"/api/workstation/strata/ui/web/sprite.svg#i-stop\"></use></svg><span data-i18n=\"composer.stop\">Stop</span></button>\n<button aria-label=\"Send\" class=\"st-btn st-btn--primary st-btn--send\" data-i18n-label=\"composer.send\" id=\"send-btn\" type=\"submit\">\n<svg class=\"st-icon\"><use href=\"/api/workstation/strata/ui/web/sprite.svg#i-send\"></use></svg></button>\n</div>\n</form>\n</div>\n</div>\n</section>\n<!-- ============================ Images ============================ -->\n<section aria-labelledby=\"tab-btn-images\" class=\"view view--images\" hidden=\"\" id=\"view-images\" role=\"tabpanel\">\n<div class=\"about\">\n<form class=\"st-card img-form\" id=\"img-form\">\n<span class=\"card-title\" id=\"img-title\">Make an image</span>\n<textarea aria-label=\"Prompt\" class=\"st-input img-prompt\" id=\"img-prompt\" placeholder=\"Describe the image…\" rows=\"3\"></textarea>\n<div class=\"img-row\">\n<label class=\"st-field\">Size\n            <select class=\"st-input\" id=\"img-size\">\n<option>1024x1024</option><option>1536x1024</option><option>1024x1536</option>\n<option>768x768</option><option>512x512</option></select></label>\n<label class=\"st-field\">Seed\n            <input class=\"st-input\" id=\"img-seed\" min=\"0\" placeholder=\"random\" type=\"number\"/></label>\n<button class=\"st-btn st-btn--primary\" id=\"img-go\" type=\"submit\">Generate</button>\n</div>\n<span class=\"composer-hint\" id=\"img-hint\">One image at a time; a chat request waits for it (and the other way round).</span>\n</form>\n<div class=\"img-results\" id=\"img-results\"></div>\n</div>\n</section>\n<!-- ============================ Monitor ============================ -->\n<section aria-labelledby=\"tab-btn-monitor\" class=\"view view--monitor\" hidden=\"\" id=\"view-monitor\" role=\"tabpanel\">\n<div class=\"monitor\">\n<div class=\"st-card state-card\">\n<div class=\"state-card__head\">\n<span class=\"card-title\">模型状态</span>\n<span class=\"badges\" id=\"state-badges\">\n<span class=\"st-badge\" data-s=\"idle\">Idle</span>\n<span class=\"st-badge\" data-s=\"unloaded\">Unloaded</span>\n<span class=\"st-badge st-badge--reading\" data-s=\"reading\">Reading</span>\n<span class=\"st-badge st-badge--generating\" data-s=\"generating\">Generating</span>\n<span class=\"st-badge st-badge--queued\" data-s=\"queued\">Queued</span>\n<span class=\"st-badge st-badge--error\" data-s=\"error\">Error</span>\n</span>\n<span class=\"muted small\" id=\"aw-unified-source\">主机遥测 + Strata</span></div>\n<div class=\"state-card__row\"><span id=\"state-label\">Waiting for a request</span><span class=\"muted\" id=\"state-detail\"></span></div>\n<div class=\"st-progress\" id=\"state-progress\"><div class=\"st-progress__bar\" id=\"state-bar\" style=\"width:0%\"></div></div>\n</div>\n<div class=\"metrics\" id=\"metrics\">\n<!-- filled by app.js: Speed, GPU load, VRAM, GPU temp, Power, PCIe, CPU, Disk read -->\n</div><div id=\"aw-unified-history\"></div>\n<div class=\"monitor-row\">\n<div class=\"st-card ctx-card\">\n<span class=\"card-title\">Context fill</span>\n<div class=\"ctx-gauge\">\n<svg aria-hidden=\"true\" class=\"st-gauge\" viewbox=\"0 0 120 120\">\n<circle class=\"st-gauge__track\" cx=\"60\" cy=\"60\" fill=\"none\" r=\"50\" stroke-dasharray=\"235.6 314.2\" stroke-linecap=\"round\" stroke-width=\"10\" transform=\"rotate(135 60 60)\"></circle>\n<circle class=\"st-gauge__fill ctx-seg ctx-seg--cached\" cx=\"60\" cy=\"60\" fill=\"none\" id=\"ctx-seg-cached\" r=\"50\" stroke-dasharray=\"0 314.2\" stroke-width=\"10\" transform=\"rotate(135 60 60)\"></circle>\n<circle class=\"st-gauge__fill ctx-seg ctx-seg--read\" cx=\"60\" cy=\"60\" fill=\"none\" id=\"ctx-seg-read\" r=\"50\" stroke-dasharray=\"0 314.2\" stroke-width=\"10\" transform=\"rotate(135 60 60)\"></circle>\n<circle class=\"st-gauge__fill ctx-seg ctx-seg--answer\" cx=\"60\" cy=\"60\" fill=\"none\" id=\"ctx-seg-answer\" r=\"50\" stroke-dasharray=\"0 314.2\" stroke-width=\"10\" transform=\"rotate(135 60 60)\"></circle>\n</svg>\n<div class=\"ctx-gauge__label\"><span class=\"ctx-gauge__pct\" id=\"ctx-pct\">0%</span><span class=\"muted\" id=\"ctx-sub\">–</span></div>\n</div>\n<!-- #4636: what fills the context window, in words as well as colour; the row of what the server does now is bold -->\n<ul class=\"ctx-legend\">\n<li id=\"ctx-row-cached\" title=\"Prompt tokens the engine already had in its cache, so they were not read again.\"><span class=\"ctx-key ctx-key--cached\"></span><span>Cached</span><span class=\"muted\" id=\"ctx-leg-cached\">–</span></li>\n<li id=\"ctx-row-read\" title=\"Prompt tokens being read now.\"><span class=\"ctx-key ctx-key--read\"></span><span>Reading</span><span class=\"muted\" id=\"ctx-leg-read\">–</span></li>\n<li id=\"ctx-row-answer\" title=\"Tokens of the answer written so far.\"><span class=\"ctx-key ctx-key--answer\"></span><span>Answer</span><span class=\"muted\" id=\"ctx-leg-answer\">–</span></li>\n<li id=\"ctx-row-free\" title=\"Room left in this model’s context window.\"><span class=\"ctx-key ctx-key--free\"></span><span>Free</span><span class=\"muted\" id=\"ctx-leg-free\">–</span></li>\n</ul>\n<p class=\"small muted ctx-note\" hidden=\"\" id=\"ctx-note\">Waiting in the queue</p>\n<div class=\"bar-row\"><span>Experts in VRAM</span><span class=\"muted\" id=\"slots-text\">–</span></div>\n<div class=\"st-progress\"><div class=\"st-progress__bar\" id=\"slots-bar\" style=\"width:0%\"></div></div>\n<div class=\"bar-row\" hidden=\"True\"><span>System RAM</span><span class=\"muted\" id=\"ram-text\">–</span></div>\n<div class=\"st-progress\" hidden=\"True\" id=\"ram-progress\"><div class=\"st-progress__bar\" id=\"ram-bar\" style=\"width:0%\"></div></div>\n<div class=\"bar-row\" hidden=\"True\"><span>GPU temperature</span><span class=\"muted\" id=\"temp-text\">–</span></div>\n<div class=\"st-progress\" data-tone=\"warn\" hidden=\"True\"><div class=\"st-progress__bar\" id=\"temp-bar\" style=\"width:0%\"></div></div>\n</div>\n<div class=\"st-card req-card\">\n<div class=\"req-head\"><span class=\"card-title\">Recent requests</span>\n<button class=\"st-btn st-btn--secondary\" hidden=\"\" id=\"req-all\">Show all</button></div>\n<div class=\"table-wrap\" id=\"req-wrap\">\n<table class=\"st-table\">\n<thead><tr><th>Time</th><th>Status</th><th class=\"num\">Prompt</th><th class=\"num\">Reused</th><th class=\"num\">Output</th>\n<th class=\"num\" title=\"New prompt tokens per second, excluding reused cache tokens (engine prompt time)\">Prefill t/s</th><th class=\"num\">Decode t/s</th><th class=\"num\" id=\"req-hit\" title=\"While writing the answer: the share of the experts looked up that were already in VRAM. Experts the GPU read over PCIe (--pcie-frac) are not counted in it; their share of all routed experts is shown after it (+N% PCIe)\">VRAM hit rate</th><th class=\"num\">Duration</th></tr></thead>\n<tbody id=\"req-body\"><tr><td class=\"muted\" colspan=\"9\">No requests yet</td></tr></tbody>\n</table>\n</div>\n<p class=\"muted req-totals\" id=\"req-totals\"></p>\n</div>\n</div>\n<div class=\"st-card cc-card\" id=\"cc-card\">\n<div class=\"req-head\"><span class=\"card-title\">Conversation cache</span><span class=\"muted small\" id=\"cc-sum\"></span></div>\n<div class=\"cc-bars\" hidden=\"\" id=\"cc-bars\">\n<div><div class=\"bar-row\"><span>Parked conversations</span><span class=\"muted\" id=\"cc-slots-text\">–</span></div>\n<div class=\"st-progress\"><div class=\"st-progress__bar\" id=\"cc-slots-bar\" style=\"width:0%\"></div></div></div>\n<div><div class=\"bar-row\"><span>Their memory (RAM)</span><span class=\"muted\" id=\"cc-mem-text\">–</span></div>\n<div class=\"st-progress\"><div class=\"st-progress__bar\" id=\"cc-mem-bar\" style=\"width:0%\"></div></div></div>\n</div>\n<dl class=\"facts\" id=\"cc-facts\"></dl>\n<p class=\"muted small cc-note\" id=\"cc-note\"></p>\n</div>\n<div class=\"st-card mcp-card\" hidden=\"\" id=\"mcp-card\">\n<div class=\"req-head\"><span class=\"card-title\">MCP servers</span><span class=\"muted small\" id=\"mcp-sum\"></span></div>\n<div class=\"mcp-list\" id=\"mcp-list\"></div>\n<p class=\"muted small mcp-note\">Their tools run on this PC with your rights, when the model decides to call them\n          (in this page's chat only; switch it off in Sampling).</p>\n</div>\n</div>\n</section>\n<!-- ============================ Experts (#5723; English only, like Monitor) ============================ -->\n<section aria-labelledby=\"tab-btn-experts\" class=\"view view--experts\" hidden=\"\" id=\"view-experts\" role=\"tabpanel\">\n<div class=\"experts\">\n<div class=\"st-card experts-card\">\n<span class=\"card-title\">Experts</span>\n<p class=\"muted small\" id=\"experts-saved\"></p>\n<p class=\"small\" id=\"experts-error\"></p>\n<div class=\"experts-grid-wrap\"><canvas hidden=\"\" id=\"experts-grid\"></canvas></div>\n<p class=\"muted small\">Darker means the model used that expert more.</p>\n<p aria-live=\"polite\" class=\"small experts-tip\" id=\"experts-tip\"></p>\n</div>\n</div>\n</section>\n<!-- ============================ About ============================ -->\n<section aria-labelledby=\"tab-btn-about\" class=\"view view--about\" hidden=\"\" id=\"view-about\" role=\"tabpanel\">\n<div class=\"about\"><div class=\"st-card cfg-card\" hidden=\"\" id=\"cfg-card\">\n<div class=\"req-head\"><span class=\"card-title\">Model settings</span><span class=\"muted small\" id=\"cfg-file\"></span></div>\n<p class=\"muted small\">Kept in the model's run config for every client. An empty field is the default. They\n          take effect the next time the model starts (close Strata's window and start it again).</p>\n<form class=\"cfg-form\" id=\"cfg-form\"></form>\n<div class=\"cfg-actions\"><button class=\"st-btn st-btn--primary\" id=\"cfg-save\" type=\"button\">Save</button>\n<span class=\"muted small\" id=\"cfg-msg\" role=\"status\"></span></div>\n</div>\n<div class=\"st-card\">\n<span class=\"card-title\">Model and engine</span>\n<dl class=\"facts\" id=\"facts-engine\"></dl>\n</div>\n<div class=\"st-card\">\n<span class=\"card-title\">This PC</span>\n<dl class=\"facts\" id=\"facts-hw\"></dl>\n</div>\n<div class=\"st-card\">\n<span class=\"card-title\">Connect your tools</span>\n<p class=\"muted\">Any OpenAI- or Anthropic-compatible client works with these addresses.</p>\n<dl class=\"facts\" id=\"facts-api\"></dl>\n</div>\n<div class=\"st-card\">\n<span class=\"card-title\">Settings</span>\n<div class=\"st-field\">\n<label class=\"st-label\" for=\"api-key\">API key <output>only if the server was started with one</output></label>\n<input autocomplete=\"off\" class=\"st-input\" id=\"api-key\" placeholder=\"Not needed\" type=\"password\"/>\n</div>\n<div class=\"st-field\">\n<label class=\"st-label\" for=\"lang\"><span data-i18n=\"settings.language\">Language</span></label>\n<select class=\"st-input\" id=\"lang\"></select>\n<span class=\"muted small\" data-i18n=\"settings.languageNote\">Chat, its settings and the buttons above are translated. The Monitor, Images and About views are still in English.</span>\n</div>\n<div class=\"toggle-row\"><span>Dark theme</span>\n<button aria-checked=\"false\" aria-label=\"Dark theme\" class=\"st-toggle\" id=\"dark-toggle\" role=\"switch\"></button></div>\n<p class=\"muted small\">Chats, settings and the key are kept in this browser only.\n          <a href=\"https://github.com/Niko1221/Strata\" rel=\"noopener noreferrer\" target=\"_blank\">Strata on GitHub</a></p>\n</div>\n\n</div>\n</section>\n</main><aside aria-hidden=\"true\" aria-label=\"Chat settings\" class=\"st-drawer\" data-i18n-label=\"drawer.title\" data-open=\"false\" id=\"drawer\">\n<div class=\"st-drawer__head\"><span class=\"card-title\" data-i18n=\"drawer.title\">Chat settings</span>\n<button aria-label=\"Close\" class=\"st-btn st-btn--icon\" data-i18n-label=\"close\" id=\"drawer-close\">\n<svg class=\"st-icon\"><use href=\"/api/workstation/strata/ui/web/sprite.svg#i-chevron\"></use></svg></button></div>\n<div class=\"st-drawer__body\">\n<div class=\"st-field\" id=\"thinking-field\">\n<label class=\"st-label\" for=\"s-thinking\"><span data-i18n=\"drawer.thinking\">Thinking</span> <output id=\"o-thinking\"></output></label>\n<div aria-label=\"Thinking\" class=\"seg\" data-i18n-label=\"drawer.thinking\" id=\"s-thinking\" role=\"radiogroup\">\n<button data-i18n=\"drawer.off\" data-v=\"none\" role=\"radio\" type=\"button\">Off</button><button data-i18n=\"drawer.low\" data-v=\"low\" role=\"radio\" type=\"button\">Low</button>\n<button data-i18n=\"drawer.medium\" data-v=\"medium\" role=\"radio\" type=\"button\">Medium</button><button data-i18n=\"drawer.high\" data-v=\"high\" role=\"radio\" type=\"button\">High</button><button data-i18n=\"drawer.max\" data-v=\"max\" hidden=\"\" role=\"radio\" type=\"button\">Max</button>\n</div>\n</div>\n<div class=\"st-field\">\n<label class=\"st-label\" for=\"s-temp\"><span data-i18n=\"drawer.temperature\">Temperature</span> <output id=\"o-temp\"></output></label>\n<input class=\"st-slider\" id=\"s-temp\" max=\"1.5\" min=\"0\" step=\"0.05\" type=\"range\"/>\n<span class=\"muted small\" data-i18n=\"drawer.temperatureNote\">0 = always the most likely word (exact, repeatable)</span>\n</div>\n<div class=\"st-field\">\n<label class=\"st-label\" for=\"s-topp\">Top-p <output id=\"o-topp\"></output></label>\n<input class=\"st-slider\" id=\"s-topp\" max=\"1\" min=\"0.05\" step=\"0.05\" type=\"range\"/>\n</div>\n<div class=\"st-field\">\n<label class=\"st-label\" for=\"s-topk\">Top-k <output id=\"o-topk\"></output></label>\n<input class=\"st-slider\" id=\"s-topk\" max=\"64\" min=\"1\" step=\"1\" type=\"range\"/>\n</div>\n<div class=\"st-field\">\n<label class=\"st-label\" for=\"s-max\"><span data-i18n=\"drawer.maxTokens\">Max tokens</span> <output data-i18n=\"drawer.maxTokensNote\">empty = until done</output></label>\n<input class=\"st-input\" data-i18n-placeholder=\"drawer.untilDone\" id=\"s-max\" min=\"1\" placeholder=\"Until done\" step=\"1\" type=\"number\"/>\n</div>\n<div class=\"st-field\">\n<label class=\"st-label\" for=\"s-seed\"><span data-i18n=\"drawer.seed\">Seed</span> <output data-i18n=\"drawer.seedNote\">empty = random</output></label>\n<input class=\"st-input\" data-i18n-placeholder=\"drawer.random\" id=\"s-seed\" min=\"1\" placeholder=\"Random\" step=\"1\" type=\"number\"/>\n</div>\n<div class=\"toggle-row\" id=\"show-thinking-row\"><span><span data-i18n=\"drawer.showThinking\">Show thinking</span><br/><span class=\"muted small\" data-i18n=\"drawer.showThinkingNote\">expanded while it streams</span></span>\n<button aria-checked=\"true\" aria-label=\"Show thinking\" class=\"st-toggle\" data-i18n-label=\"drawer.showThinking\" id=\"s-show\" role=\"switch\"></button></div>\n<div class=\"toggle-row\"><span><span data-i18n=\"drawer.math\">Render math</span><br/><span class=\"muted small\" data-i18n=\"drawer.mathNote\">draw equations in answers as formulas (works offline)</span></span>\n<button aria-checked=\"false\" aria-label=\"Render math\" class=\"st-toggle\" data-i18n-label=\"drawer.math\" id=\"s-math\" role=\"switch\"></button></div>\n<div class=\"toggle-row\" hidden=\"\" id=\"mcp-row\"><span><span data-i18n=\"drawer.mcp\">Use tools from MCP servers</span><br/><span class=\"muted small\" id=\"mcp-row-sub\">the model may call them while it answers</span></span>\n<button aria-checked=\"true\" aria-label=\"Use tools from MCP servers\" class=\"st-toggle\" data-i18n-label=\"drawer.mcp\" id=\"s-mcp\" role=\"switch\"></button></div>\n<div class=\"toggle-row\" hidden=\"\" id=\"esp-row\"><span>Experimental speed projection<br/><span class=\"muted small\">the\n      engine's control vector; off = the stock model. Switching reads the chat again once</span></span>\n<button aria-checked=\"true\" aria-label=\"Experimental speed projection\" class=\"st-toggle\" id=\"s-esp\" role=\"switch\"></button></div>\n<div class=\"toggle-row\"><span><span data-i18n=\"drawer.share\">Use for other apps too</span><br/><span class=\"muted small\" data-i18n=\"drawer.shareNote\">omp and other API clients get\n      these settings for anything they do not set themselves</span></span>\n<button aria-checked=\"false\" aria-label=\"Use for other apps too\" class=\"st-toggle\" data-i18n-label=\"drawer.share\" id=\"s-share\" role=\"switch\"></button></div>\n<div aria-labelledby=\"g-chats\" class=\"drawer-group\" role=\"group\">\n<h3 class=\"drawer-group__title\" data-i18n=\"drawer.chats\" id=\"g-chats\">Chats</h3>\n<div class=\"toggle-row\"><span><span data-i18n=\"drawer.list\">Saved chats list</span><br/><span class=\"muted small\" data-i18n=\"drawer.listNote\">keeps every chat in a list on the left, in this browser only. Off: one chat, as before</span></span>\n<button aria-checked=\"false\" aria-label=\"Saved chats list\" class=\"st-toggle\" data-i18n-label=\"drawer.list\" id=\"s-list\" role=\"switch\"></button></div>\n<div class=\"toggle-row\"><span><span data-i18n=\"drawer.edit\">Edit and rewind messages</span><br/><span class=\"muted small\" data-i18n=\"drawer.editNote\">edit an answer, ask for a new one, or go back to an earlier message (with an Undo)</span></span>\n<button aria-checked=\"false\" aria-label=\"Edit and rewind messages\" class=\"st-toggle\" data-i18n-label=\"drawer.edit\" id=\"s-edit\" role=\"switch\"></button></div>\n<div class=\"st-field\">\n<label class=\"st-label\" for=\"s-busy\"><span data-i18n=\"drawer.busy\">When you send while it is answering</span></label>\n<div aria-label=\"When you send while it is answering\" class=\"seg seg--3\" data-i18n-label=\"drawer.busy\" id=\"s-busy\" role=\"radiogroup\">\n<button data-i18n=\"drawer.busyWait\" data-v=\"wait\" role=\"radio\" type=\"button\">Wait</button><button data-i18n=\"drawer.busyQueue\" data-v=\"queue\" role=\"radio\" type=\"button\">Send after</button>\n<button data-i18n=\"drawer.busyInterject\" data-v=\"interject\" role=\"radio\" type=\"button\">Interrupt</button>\n</div>\n<span class=\"muted small\" id=\"o-busy\"></span>\n</div>\n</div>\n<div class=\"drawer-actions\">\n<button class=\"st-btn st-btn--secondary\" data-i18n=\"drawer.reset\" id=\"s-reset\" type=\"button\">Reset</button>\n<button class=\"st-btn st-btn--primary\" data-i18n=\"drawer.apply\" id=\"s-apply\" type=\"button\">Apply</button>\n</div>\n</div>\n</aside><div class=\"scrim\" hidden=\"\" id=\"scrim\"></div><div aria-live=\"polite\" class=\"st-toasts\" id=\"toasts\"></div><button aria-label=\"Switch between light and dark\" class=\"st-btn st-btn--icon\" data-i18n-label=\"theme.label\" data-i18n-title=\"theme.title\" hidden=\"True\" id=\"theme-btn\" title=\"Light / dark\">\n<svg class=\"st-icon\"><use href=\"/api/workstation/strata/ui/web/sprite.svg#i-moon\" id=\"theme-icon\"></use></svg></button>", "controls": "<span aria-live=\"polite\" class=\"st-pill\" data-state=\"idle\" id=\"pill\" role=\"status\">\n<span class=\"st-pill__dot\"></span><span data-i18n=\"pill.connecting\" id=\"pill-text\">Connecting…</span></span><button class=\"st-btn st-btn--secondary\" disabled=\"\" id=\"unload-btn\" title=\"Waiting for the server\" type=\"button\">…</button>"};
  const pageTitles={overview:'工作站总览',monitor:'监控中心',infra:'硬件与存储',services:'服务管理',remote:'远程开发','model-settings':cfg.strataEnabled?'Strata · 模型设置':'模型设置'};
  const systemParts={gpu:'显卡',cpu:'处理器',ram:'内存'};
  function updateConsole(){
    if(!current)return;
    const data=current,ts=data.tailscale||{},hostInfo=data.host||{};
    nativeApp?.host(data);
    const ip=ts.ip||'';
    txt('overview-host',hostInfo.name||'—');
    txt('overview-os',hostInfo.os||'Ubuntu');
    txt('summary-net',ts.online?'已连接':'离线');
    const sshState=ts.ssh===true?'已启用':ts.ssh===false?'未启用':'未知';
    txt('overview-ssh',sshState);
    const gpu=(data.gpu||[])[0]||{}, sys=data.services||{};
    txt('overview-cpu',(hostInfo.cpuModel||'—').replace('AMD ','').replace(' 16-Core Processor',''));
    txt('overview-cores',hostInfo.cores?hostInfo.cores+' 核 / '+hostInfo.threads+' 线程':'—');
    txt('overview-gpu',(gpu.name||'—').replace('NVIDIA GeForce ',''));
    txt('overview-vram',gpu.memoryTotalMiB?Math.round(gpu.memoryTotalMiB/1024)+' GiB 显存':'—');
    for(const id of ['homepage','remote']){
      const el=$('overview-'+id+'-state');
      const state=sys[id];
      el.dataset.tone=state==='active'?'on':state==='failed'?'error':'off';
      el.querySelector('span').textContent=state==='active'?'运行中':state==='inactive'?'已停止':state==='failed'?'异常':state==='unconfigured'?'未配置':'未知';
    }
    txt('service-tail-ip',ts.ip||'—');
    txt('service-tail-dns',ts.dns||'—');
    txt('service-tail-peers',Number.isFinite(ts.onlinePeers)?ts.onlinePeers+' / '+(Number.isFinite(ts.peerCount)?ts.peerCount:'—'):'—');
    txt('service-tail-ssh',sshState);
    txt('service-tail-daemon',sys.tailscale==='active'?'运行中':sys.tailscale==='inactive'?'已停止':'未知');
    txt('service-tail-version',ts.version||'—');
    pill('service-tail-status',ts.online?'ok':'bad',ts.online?'已连接':'离线');
    const list=$('tail-peer-list');
    list.replaceChildren();
    if(Array.isArray(ts.peers)&&ts.peers.length){
      for(const peer of ts.peers.slice(0,20)){
        const row=document.createElement('div');row.className='tail-peer-row';
        const identity=document.createElement('div'),label=document.createElement('strong'),sub=document.createElement('small');
        label.textContent=peer.name||'未知设备';sub.textContent=[peer.os,peer.ip].filter(Boolean).join(' · ');
        identity.append(label,sub);
        const state=document.createElement('span');state.className='unit-state';state.dataset.tone=peer.online?'on':'off';
        const dot=document.createElement('i');dot.className='studio-led';const stateText=document.createElement('span');stateText.textContent=peer.online?'在线':'离线';state.append(dot,stateText);
        row.append(identity,state);list.append(row);
      }
    }else{const msg=document.createElement('div');msg.className='aw-subtle';msg.textContent=Array.isArray(ts.peers)?'暂无其他设备':'正在读取设备信息';list.append(msg);}

    txt('remote-host',hostInfo.name||'—');
    txt('remote-ssh-state',sshState);
    txt('remote-ssh',sshCommand(ip)||'Tailscale 未连接');
    txt('remote-config',sshConfig(ip)||'连接 Tailscale 后生成');
    txt('remote-api',remoteApi||'未配置 · 可使用 SSH 隧道');
    txt('local-api',localApi);
    txt('dashboard-url',cfg.publicUrl||'本机入口 · '+location.origin);
    txt('board-info',hostInfo.board||'—');
    txt('cpu-info',hostInfo.cpuModel||'—');
    txt('gpu-info',(data.gpu||[]).map(v=>v.name).join(' / ')||'未检测到 NVIDIA GPU');
    txt('ram-info',data.ram?.total?gib(data.ram.total):'—');
    const disk=(data.disks||[]).find(v=>v.system||v.path==='/');
    txt('disk-info',disk?.total?gib(disk.total):'—');
    txt('overview-ram',data.ram?.total?gib(data.ram.total):'—');
    txt('overview-disk',disk?.total?gib(disk.total):'—');
    for(const key of ['ip','ssh','config','remote-api'])root.querySelectorAll('[data-copy="'+key+'"]').forEach(b=>b.disabled=key==='remote-api'?!remoteApi:!ip);
    const alerts=Array.isArray(data.alerts)?data.alerts:[];
    const alertBox=$('overview-alerts');alertBox.hidden=!alerts.length;
    if(alerts.length){
      txt('overview-alert-text',alerts.slice(0,3).map(a=>a.name==='system_clock_sync_state'?'系统时间同步警告':(a.name||a.chart||'系统告警')).join(' · ')+(alerts.length>3?' 等 '+alerts.length+' 项':''));
    }
  }
  const trend=root.querySelector('.aw-history');
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let runningTransitions=[];
  const navList=root.querySelector('.aw-nav');
  const navMarker=document.createElement('span');
  navMarker.className='nav-marker';navMarker.setAttribute('aria-hidden','true');navList.prepend(navMarker);
  function alignNav(){
    const active=navList.querySelector('.active');if(!active)return;
    navMarker.style.width=active.offsetWidth+'px';navMarker.style.height=active.offsetHeight+'px';
    navMarker.style.transform='translate('+active.offsetLeft+'px,'+active.offsetTop+'px)';
    if(active.offsetLeft<navList.scrollLeft||active.offsetLeft+active.offsetWidth>navList.scrollLeft+navList.clientWidth){
      navList.scrollTo({left:active.offsetLeft-Math.max(4,(navList.clientWidth-active.offsetWidth)/2),behavior:reduceMotion.matches?'instant':'smooth'});
    }
  }
  new ResizeObserver(alignNav).observe(navList);
  document.fonts.ready.then(alignNav);
  const lastReadings=new WeakMap();
  let lastAnimatedSample=null;
  function enterPage(page){
    alignNav();
    for(const motion of runningTransitions)motion.cancel();
    runningTransitions=[];
    if(reduceMotion.matches)return;
    const blocks=Array.from($(page).children).filter(el=>!el.hidden);
    for(const [index,el] of [root.querySelector('.console-heading'),...blocks].entries()){
      const animation=el.animate([{opacity:.65,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],
        {duration:180,delay:Math.min(index,4)*15,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'});
      runningTransitions.push(animation);
    }
  }
  reduceMotion.addEventListener('change',()=>{if(reduceMotion.matches)runningTransitions.forEach(a=>a.cancel());});
  function acknowledgeSample(){
    if(lastAnimatedSample===lastUpdate)return;
    lastAnimatedSample=lastUpdate;
    const values=root.querySelectorAll('.aw-metric-value span,.perf-facts strong');
    for(const el of values){
      const before=lastReadings.get(el),after=el.textContent;
      lastReadings.set(el,after);
      if(before!==undefined&&before!==after&&el.offsetWidth&&!reduceMotion.matches&&!document.hidden){
        el.animate([{transform:'translateY(3px)',opacity:.72},{transform:'none',opacity:1}],{duration:230,easing:'ease-out'});
      }
    }
    if(probeTime!==null){if(probeTime<lastUpdate-900)clearProbe();else showProbe(probeTime);}
    if(paused||reduceMotion.matches||document.hidden)return;
    const pill=$('live-state');
    pill.animate([{boxShadow:'0 0 0 0 var(--sample-ring)'},{boxShadow:'0 0 0 6px transparent'}],{duration:650,easing:'ease-out'});
  }
  function serviceTotals(items){
    if(cfg.platform==='windows')items=items.filter(item=>!['netdata','cockpit'].includes(item.id));
    const active=items.filter(item=>item.state==='active').length;
    const waiting=items.filter(item=>item.state==='inactive').length;
    const other=items.length-active-waiting;
    txt('units-active',active);txt('units-total',items.length);
    txt('units-idle',waiting);txt('units-other',other);

  }

  const plot=trend.querySelector('.aw-chart');
  plot.tabIndex=0;plot.setAttribute('aria-label','资源趋势。使用左右方向键查看历史采样，Escape 关闭读数。');
  const probe=document.createElement('div');
  probe.className='plot-probe';probe.hidden=true;
  const readout=document.createElement('output');
  readout.className='plot-readout';readout.hidden=true;
  plot.append(probe,readout);
  let probeTime=null;
  function clearProbe(){probeTime=null;probe.hidden=true;readout.hidden=true;}
  function timesInView(){
    return [...new Set([...series].flatMap(key=>(history[key]||[])
      .filter(([time,value])=>Number.isFinite(time)&&Number.isFinite(value)&&time>=lastUpdate-900&&time<=lastUpdate)
      .map(([time])=>time)))].sort((a,b)=>a-b);
  }
  function showProbe(time,keyboard=false){
    if(!Number.isFinite(time)||!series.size){clearProbe();return;}
    probeTime=time;
    const fraction=(34+592*clamp((time-lastUpdate+900)/9)/100)/630;
    probe.hidden=false;probe.style.left=(fraction*100)+'%';
    readout.hidden=false;readout.setAttribute('aria-live',keyboard?'polite':'off');
    const stamp=new Date(time*1000).toLocaleTimeString('zh-CN',{hour12:false});
    const values=[...series].map(key=>{
      const row=(history[key]||[]).find(r=>r[0]===time);
      return key.toUpperCase()+' '+(Number.isFinite(row?.[1])?Math.round(row[1])+'%':'—');
    });
    readout.textContent=stamp+'  ·  '+values.join('   ');
    readout.style.left=Math.max(0,Math.min(plot.clientWidth-readout.offsetWidth,plot.clientWidth*fraction-readout.offsetWidth/2))+'px';
  }
  plot.addEventListener('pointermove',event=>{
    const bounds=plot.getBoundingClientRect();
    const fraction=((event.clientX-bounds.left)/bounds.width*630-34)/592;
    const target=lastUpdate-900+900*fraction;
    const nearest=timesInView().reduce((best,t)=>best===null||Math.abs(t-target)<Math.abs(best-target)?t:best,null);
    showProbe(nearest);
  });
  trend.querySelector('.aw-legend').addEventListener('click',clearProbe);
  plot.addEventListener('pointerleave',clearProbe);
  plot.addEventListener('blur',clearProbe);
  plot.addEventListener('keydown',event=>{
    if(event.key==='Escape'){clearProbe();return;}
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();const times=timesInView();if(!times.length)return;
    const index=probeTime===null?times.length-1:times.indexOf(probeTime);
    const next=event.key==='Home'?0:event.key==='End'?times.length-1:Math.min(times.length-1,Math.max(0,index+(event.key==='ArrowLeft'?-1:1)));
    showProbe(times[next],true);
  });

  const strataRoot=$('strata');
  const aiPages={monitor:'monitor','model-settings':'about'};
  let nativeApp=null;
  // The original application is mounted once and retained throughout navigation.
  function openNative(page){
    if(!nativeApp){
      const csp=document.createElement('meta');csp.httpEquiv='Content-Security-Policy';csp.content="frame-src 'none'";
      document.head.append(csp);
      strataRoot.insertAdjacentHTML('beforeend',nativeMarkup.views);
      if(!cfg.strataEnabled){
        const about=strataRoot.querySelector('#view-about .about');
        const notice=document.createElement('article');
        notice.className='st-card node-generic-model';
        notice.innerHTML='<span class="card-title">OpenAI 兼容模型服务</span><p class="muted">当前使用通用 API。模型运行参数由所用推理引擎管理。启用 Strata 集成后可在这里调整 Strata 原生参数。</p><a href="#aw-services">管理本地服务 ↗</a>';
        about.prepend(notice);
        Array.from(about.children).filter(card=>card!==notice).forEach(card=>card.hidden=true);
      }

      aiControls.innerHTML=nativeMarkup.controls;
      const serviceStart=document.createElement('button');
      serviceStart.type='button';serviceStart.id='aw-ai-service';serviceStart.className='st-btn st-btn--secondary unit-action unit-start';
      serviceStart.textContent='启动服务';serviceStart.dataset.unit='model';serviceStart.dataset.verb='start';serviceStart.disabled=true;
      aiControls.prepend(serviceStart);
      if(serviceState.has('model'))paintService(serviceState.get('model'));
      nativeApp=mountNativeStrata(strataRoot,root,aiPages[page],t=>{
        root.dataset.theme=t;refreshThemeIcon();
        try{localStorage.setItem('aw-theme',t);}catch{}
      },alignNav);
      $('unified-history').append($('threads'));
      if(current)nativeApp.host(current);
    }else nativeApp.show(aiPages[page]);
  }
  function navigate(){
    const [key,detail]=location.hash.replace(/^#aw-/,'').split('/');
    const computeDetail=Object.hasOwn(systemParts,detail||'');
    const page=['strata','chat','images','experts'].includes(key)?'model-settings':key==='model-panel'?'services':key==='performance'||key==='inference'||key==='infra'&&computeDetail?'monitor':Object.hasOwn(pageTitles,key)?key:'overview';
    const part=page==='monitor'&&computeDetail?detail:'gpu';
    const isAI=Object.hasOwn(aiPages,page);
    for(const id of ['overview','infra','services','remote'])$(id).hidden=id!==page;
    strataRoot.hidden=!isAI;aiControls.hidden=!isAI;
    root.dataset.page=page;root.dataset.part=part;root.dataset.ai=String(isAI);
    if(isAI)openNative(page);else nativeApp?.hide();
    $('strata-nav').hidden=true;
    $('threads').hidden=page!=='monitor';
    if(page==='monitor'){
      $('unified-history').prepend(trend);
    }else{
      $('performance-chart').append(trend);
    }
    txt('page-title',pageTitles[page]);document.title=pageTitles[page]+' · Node';
    root.querySelectorAll('.aw-nav a,.strata-local-tabs a').forEach(a=>{
      const active=a.hash==='#aw-'+page||a.hash==='#aw-strata'&&page==='model-settings';
      a.classList.toggle('active',active);
      if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    });
    clearProbe();updateConsole();if(isAI){alignNav();}else enterPage(page);root.querySelector('.aw-main').scrollTo({top:0,behavior:'instant'});window.scrollTo({top:0,behavior:'instant'});if(page==='services'&&detail==='tailscale')requestAnimationFrame(()=>$('service-tail-panel').scrollIntoView({block:'start'}));
  }
  window.addEventListener('hashchange',navigate);
  document.body.append(root);
  if(!local)root.querySelectorAll('a[href^="about:blank"]').forEach(a=>a.hidden=true);
  if(cfg.platform==='windows'){
    root.querySelectorAll('a[href*=":9090"],a[href*=":19999"]').forEach(a=>a.hidden=true);
    for(const id of ['netdata','cockpit']){
      root.querySelector('#aw-overview [data-state="'+id+'"]')?.closest('.service-line')?.setAttribute('hidden','');
      root.querySelector('#aw-services button[data-unit="'+id+'"]')?.closest('.unit-row')?.setAttribute('hidden','');
    }
    const access=$('system-access');access.querySelector('summary').textContent='Windows 任务管理';access.querySelector('p').textContent='Windows 模型和遥测由任务计划程序管理。Cockpit、Netdata 是 Linux 可选组件。';
    access.querySelector('code').textContent='Get-ScheduledTask -TaskName "NodeConsole-*"';
  }
  const topActions=root.querySelector('.aw-top-actions');
  root.querySelector('.aw-sidebar').append(topActions);
  const aiControls=document.createElement('div');aiControls.className='node-ai-controls';aiControls.hidden=true;
  topActions.prepend(aiControls);
  root.querySelectorAll('.aw-nav a').forEach(a=>a.classList.add('st-tab'));
  root.querySelectorAll('.aw-card-title h3').forEach(el=>el.classList.add('card-title'));
  root.querySelectorAll('.aw-progress>span').forEach(el=>el.classList.add('st-progress__bar'));
  const refreshThemeIcon=()=>{$('theme').innerHTML=svg(root.dataset.theme==='dark'?'sun':'moon');};
  refreshThemeIcon();$('theme').addEventListener('click',()=>{
    refreshThemeIcon();
    try{localStorage.setItem('strata.theme',root.dataset.theme);}catch{}
    nativeApp?.theme(root.dataset.theme);
  });
  window.addEventListener('storage',event=>{
    if(event.key==='strata.theme'&&['light','dark'].includes(event.newValue)){
      root.dataset.theme=event.newValue;refreshThemeIcon();nativeApp?.theme(event.newValue);
      try{localStorage.setItem('aw-theme',event.newValue);}catch{}
    }
  });
  navigate();document.body.classList.add('aw-ready');syncServices();refresh();timer=setInterval(()=>{if(!paused)refresh();},5000);window.addEventListener('pagehide',()=>{clearInterval(timer);clearTimeout(controlTimer);},{once:true});
})();
