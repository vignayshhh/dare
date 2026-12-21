const fs = require('node:fs');
const path = require('node:path');
const scenes = {};
const stand = 'M40 48V80 M40 80L27 100 M40 80L53 100';
function add(id, label, arms, prop = '', cue = '', motion = 'breathe', body = stand) {
  scenes[id] = { label, body, arms, prop, cue, motion };
}
add('available', 'Around', 'M40 56L23 67 M40 56L55 63L63 49', '', 'M67 45L70 42 M69 51H73', 'wave');
add('sleeping', 'Sleeping', 'M40 57L51 63L58 52 M40 57L29 67L39 72', '', 'M65 25H70L65 30H70 M68 14H74L68 20H74 M63 3H71L63 10H71', 'sleep', 'M40 48L43 79 M43 79L27 87L34 100 M43 79L56 87L53 100');
add('watching-tv', 'Watching TV', 'M40 56L25 66L29 70 M40 56L53 66L57 61', 'M52 60L57 56L62 61L57 65Z M56 59L58 61', 'M3 66H23V81H3Z M9 85H18 M13 81V85', 'watch', 'M40 48V79 M40 79L25 85L25 99 M40 79L52 85L52 99');
add('studying', 'Studying', 'M40 55L22 65L28 70 M40 55L58 65L52 70', 'M26 64Q33 61 40 66Q47 61 54 64V78Q47 75 40 80Q33 75 26 78Z M40 66V80 M30 68L36 70 M44 70L50 68', '', 'read');
add('gaming', 'Gaming', 'M40 55L21 63L28 70 M40 55L59 63L52 70', 'M30 65Q27 65 26 70L24 78Q25 82 29 78L33 75H47L51 78Q55 82 56 78L54 70Q53 65 50 65Z M31 69V74 M28.5 71.5H33.5 M47 69H47.2 M51 73H51.2', '', 'game');
add('working', 'Working', 'M40 55L21 65L29 73 M40 55L59 65L51 73', 'M27 65H53L51 79H29Z M24 82H56 M39 72H41', '', 'type');
add('music', 'Listening', 'M40 56L24 65L18 47 M40 56L56 68', 'M14 29V24A26 23 0 0 1 66 24V29 M13 26H18V38H13Z M62 26H67V38H62Z', 'M71 42V52Q65 50 66 54Q70 57 71 52 M71 42L76 40V48', 'groove');
add('eating', 'Eating', 'M40 55L22 67L29 74 M40 55L55 62L59 48', 'M27 72H48Q46 82 38 82Q30 82 27 72Z M59 48V42 M56 40Q59 36 62 40Q62 44 59 44Q56 44 56 40', 'M31 66Q28 63 31 60 M40 66Q37 63 40 60', 'eat');
add('gym', 'At the gym', 'M40 56L23 65L21 54 M40 56L57 65L59 54', 'M12 52H29 M14 47V57 M18 45V59 M25 47V57 M51 52H68 M55 47V57 M62 45V59 M66 47V57', '', 'lift');
add('commuting', 'On the move', 'M40 56L24 67 M40 56L55 65L59 75', 'M54 77H67V91H54Z M58 77V73H63V77 M56 95H57 M64 95H65', 'M7 80H18 M10 86H20', 'walk', 'M40 48V79 M40 79L26 88L19 98 M40 79L51 88L59 98');
add('partying', 'Out out', 'M40 55L23 62L15 48 M40 55L57 48L62 37', '', 'M5 30L8 33 M72 63L75 60 M6 53L10 52 M71 9L74 12', 'dance', 'M40 48V79 M40 79L25 91L18 90 M40 79L53 100');
add('chilling', 'Chilling', 'M40 56L18 51L22 37 M40 56L62 51L58 37', 'M17 79V89H63V79 M23 89V99 M57 89V99', '', 'breathe', 'M40 48V77 M40 77L54 88L36 98 M40 77L27 88L48 98');
add('coffee', 'Coffee run', 'M40 56L24 69 M40 56L55 65L59 57', 'M52 49H64V59Q58 65 52 59Z M64 51H68Q72 56 64 57', 'M55 44Q52 41 55 38 M62 44Q59 41 62 38', 'sip');
fs.writeFileSync(path.join(__dirname, 'concepts.json'), JSON.stringify(scenes, null, 2));
fs.writeFileSync(path.join(__dirname, 'canvas.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><title>Stickman activity canvas</title><style>body{margin:0;background:#090c0b;color:#eee;font:15px system-ui;padding:32px}h1{font-size:26px}p{color:#9ca8a1}canvas{width:min(100%,1040px);height:auto}</style><h1>Little lives. Same white lines.</h1><p>13 activity studies / original avatar proportions / held props / quiet motion</p><canvas width="1040" height="780" aria-label="Canvas sketches for thirteen stickman activities"></canvas><script>const scenes=${JSON.stringify(scenes)};const c=document.querySelector('canvas'),x=c.getContext('2d');x.lineCap='round';x.lineJoin='round';Object.entries(scenes).forEach(([id,s],i)=>{const col=i%5,row=Math.floor(i/5);x.save();x.translate(col*208+64,row*250+28);x.strokeStyle='#f5f5f5';x.lineWidth=2.6;x.beginPath();x.arc(40,24,23,0,Math.PI*2);x.stroke();x.fillStyle='#eee';x.font='bold 12px system-ui';x.textAlign='center';x.fillText('YOU',40,28);x.stroke(new Path2D(s.body));x.stroke(new Path2D(s.arms));x.lineWidth=1.8;x.stroke(new Path2D(s.prop));x.lineWidth=1.4;x.stroke(new Path2D(s.cue));x.font='600 14px system-ui';x.fillText(s.label,40,140);x.fillStyle='#89978f';x.font='12px system-ui';x.fillText(s.motion+' / white linework',40,163);x.restore()});</script></html>`);
