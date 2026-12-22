// Every friend has a life outside the quest. This small, deterministic dialogue
// tree gives players a choice between campus gossip and the evidence they need.
// All information that affects the puzzle still comes through the engine.
export const friendStories=[
 {
  opening:"Karthik: Bro, I went to the club yesterday. There was this ridiculously cute girl in black who actually laughed at my terrible jokes. Riya says I'm delusional. Anyway, guess what happened next?",
  redirect:"Bro, the REFUND. Did you get yours?",
  options:["Okay, did you get her Instagram?","Wait, what happened after that?"],
  replies:[
   "Karthik: I asked for her Instagram and accidentally showed her my college ERP QR code. She said, ‘Is this your attendance app?’ I wanted the floor to swallow me. Riya is STILL laughing.",
   "Riya: And then he called an auto home and spent ₹400. He's been refreshing her profile ever since. Karthik: Don't expose me like that, bro! You're holding a whole file though. Is this about the refund?"
  ],
  pivot:"Oh SHIT, the refund! Sorry, bro. Riya actually did this last week. Listen."
 },
 {
  opening:"Bro, the college fest reel got 12,000 views! Except the faculty saw me dancing and asked why I was absent from class. I have NO idea how to explain that one.",
  redirect:"Leave the reel. I need my attendance fixed.",
  options:["Show me the reel, bro.","So what did the faculty say?"],
  replies:[
   "Riya: Here, the comments are just people asking which college has a DJ and which one has strict attendance. Karthik: Imagine being famous for bunking a lecture you weren't even in.",
   "Karthik: Ma'am sent a screenshot of the reel to the class group at 7 AM. My mum liked it before I did. Wait, your event dates are also wrong?"
  ],
  pivot:"Ah, attendance! Don't just collect signatures; the dates matter. Here's the actual mess."
 },
 {
  opening:"My UPI balance says ₹23.70. Yesterday I told everyone I was treating them to chai and now I'm surviving on three biscuits. College economics is brutal, bro.",
  redirect:"That's why I need my scholarship. Help!",
  options:["How did you blow your entire balance?","What did you eat for dinner then?"],
  replies:[
   "Karthik: Five chai, four samosas, one ‘I'll pay you back bro’ friend. Somehow I became the sponsor of the entire hostel. Never trust a group order.",
   "Riya: He ate a free birthday cake in the common room and called it dinner. Karthik: Economically efficient. Anyway, why are you carrying a bank slip?"
  ],
  pivot:"Scholarship? Oh, same portal rejected mine. The mistake was embarrassingly small."
 },
 {
  opening:"Arjun borrowed my charger AGAIN. He says it's in the hostel. Dev says it's at the library. At this point I'm convinced all our stuff is a shared campus resource.",
  redirect:"Speaking of borrowed stuff, where is my library book?",
  options:["Please tell me you got the charger back.","Who has it now?"],
  replies:[
   "Riya: Nope. He sent a photo of a charging cable with no plug. Apparently that's ‘basically the same thing’. Bro, I'm running on 2%.",
   "Karthik: Dev put three chargers in a hostel drawer and labeled it ‘lost and found’. Mine was literally in use by the guy sitting next to it. Wait, you're looking for a book too?"
  ],
  pivot:"Hold on, I actually saw something about your book. This is useful."
 },
 {
  opening:"Bro, my group project teammate just posted ‘built different’ on LinkedIn. His contribution was opening the GitHub repo and spelling Python wrong in the README.",
  redirect:"My prototype demo is at NOON. I need the actual lab kit.",
  options:["No way. Send me the post.","Did anybody call him out?"],
  replies:[
   "Karthik: The post says ‘Led end-to-end AI innovation’. He called the breadboard a motherboard. It has 80 likes already. I'm deleting the internet.",
   "Riya: The faculty asked him to explain his contribution and he said ‘I mostly handled the strategic vision’. At least your prototype has a working LED. What happened to the kit?"
  ],
  pivot:"Okay okay, lab kit. We returned that yesterday; the inventory record is the problem."
 }
];
export const gossipCost=[6,8];
export const gossipStage=s=>Math.min(2,Math.max(0,Number(s.banterStage)||0));
export function friendPrompt(s){
 let story=friendStories[s.i],stage=gossipStage(s);
 if(s.friend)return {line:"Riya: Didn't we already solve this? Come on, you've got a deadline. Ask for the clue again if you need it.",choices:[["Remind me of the actual process","friend"],["Help Riya find her misplaced ID","help"]]};
 let line=stage===0?story.opening:stage===1?story.replies[0]:story.replies[1];
 return {line,choices:[[story.redirect,"friend"],...(stage<2?[[story.options[stage]+" ("+gossipCost[stage]+" min)","gossip"]]:[]),["Help Riya find her misplaced ID (5 min)","help"]]};
}
export function gossipReply(s){return friendStories[s.i].replies[Math.min(1,Math.max(0,gossipStage(s)-1))]}
