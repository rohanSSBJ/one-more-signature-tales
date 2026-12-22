import {has} from './engine.js';
// The hint is evidence-aware. It points to the next plausible lead without
// auto-solving a signature, record correction, or dialogue choice.
export function nextLead(s){if(s.status!=='play')return null;const i=s.i;
 if(i===3){if(!s.friend)return 'friends';if(!s.notes.some(n=>n.key==='custody'))return 'senior';if(!has(s,'Recovered book: CS-417'))return 'hostel';if(!has(s,'Library clearance stamp'))return 'library';return 'registrar'}
 if(!s.friend&&!s.verified)return 'friends';
 if(i===1&&!has(s,'Event roster'))return 'sports';
 if(i===4&&!has(s,'Return receipt: LAB-204'))return 'sports';
 if(!s.verified)return 'notice';
 if(i===0){if(!has(s,'Coordinator stamp'))return 'coordinator';if(!has(s,'Receipt copies'))return 'copy';return 'accounts'}
 if(i===1){if(!has(s,'Corrected date sheet')||!has(s,'Coordinator acknowledgement'))return 'coordinator';if(!has(s,'Mentor recommendation'))return 'faculty';if(!has(s,'Invitation copy'))return 'copy';return 'registrar'}
 if(i===2){if(!has(s,'Coordinator eligibility note'))return 'coordinator';if(!has(s,'Corrected application ID: 05217')||!has(s,'Admin verification'))return 'registrar';if(!has(s,'Bank proof copy'))return 'copy';return 'accounts'}
 if(i===4){if(!has(s,'Corrected inventory record')||!has(s,'Lab access pass'))return 'coordinator';if(!has(s,'Booking copy'))return 'copy';return 'faculty'}
 return null
}
