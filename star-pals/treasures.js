// Original vector icons. The wardrobe and pet use the same art as the field guide.
let serial=0
const palette=[['#b5f7ff','#44b8f4','#2765c3'],['#f2cdff','#ac78fa','#6435bc'],['#b8ffed','#26dfbc','#077894'],['#ffe7f4','#ff79a8','#cf397e']]
export function jewel(i,pink=false){
 const uid='treasure'+(++serial)
 const grade=i<12?Math.floor(i/4):i<18?(i-12)%3:1
 const gradient=(name,colors)=>'<linearGradient id="'+uid+name+'" x1="25%" x2="62%" y2="100%">'+colors.map((color,j)=>'<stop offset="'+j/(colors.length-1)+'" stop-color="'+color+'"/>').join('')+'</linearGradient>'
 const defs=gradient('a',palette[pink?3:grade])+gradient('g',['#fffbd2','#ffd43b','#ec7b12'])+gradient('l',['#ecffb3','#86dc43','#12936d'])+gradient('b',['#ffdb95','#ca7636','#853f21'])+gradient('r',['#ffc7df','#ff6784','#cb265a'])+gradient('v',['#e6ccff','#8972ec','#4132ac'])
 const star=(x,y,r,f='G')=>'<path fill="'+f+'" transform="translate('+x+' '+y+') scale('+r/20+')" stroke="#9d521c" stroke-width="2.3" d="M0-20 6-7 20-5 10 5 12 19 0 12-12 19-10 5-20-5-6-7Z"/>'
 const glint=(x,y,s,f='white')=>'<path stroke="none" fill="'+f+'" transform="translate('+x+' '+y+') scale('+s+')" d="M0-13Q2-2 10 0Q2 2 0 13Q-2 2-10 0Q-2-2 0-13"/>'
 const leaf=(x,y,r,c='L')=>'<g transform="translate('+x+' '+y+') rotate('+r+')"><path fill="'+c+'" d="M0 0Q-32-17 0-49Q31-15 0 0Z"/><path stroke="#fffbd4" fill="none" stroke-width="2.5" d="M0-1V-34M0-16L8-24M0-12L-9-20"/></g>'
 const gem=(x,y)=>'<g transform="translate('+x+' '+y+')"><path fill="G" d="M0-23 18 0 0 23-18 0Z"/><path fill="A" d="M0-16 12 0 0 16-12 0Z"/><path fill="white" stroke="none" opacity=".8" d="M0-13V0H-9Z"/></g>'
 let shape
 switch(i){
 case 0:shape='<path d="M20 68C0 61 7 34 26 35C26 8 68 4 74 33C95 28 105 64 81 68Z"/><path stroke="white" fill="none" stroke-width="6" d="M36 32Q39 23 49 23"/><rect x="14" y="59" width="73" height="23" rx="10" fill="#fffdf0"/>'+star(51,61,17);break
 case 1:shape='<path d="M40 41Q39 85 12 88L16 72 5 68Q19 64 21 41Z"/><path d="M18 31Q50 11 85 31L83 46 51 86 18 49Z"/><path d="M28 47 51 73 75 46" stroke="#fff8b1" fill="none" stroke-width="4"/><path d="M18 24Q46 43 85 24L88 39Q53 57 14 41Z"/>'+star(29,40,13);break
 case 2:shape='<rect x="36" y="9" width="28" height="24" rx="10" fill="B"/><rect x="13" y="24" width="74" height="66" rx="15"/><rect x="25" y="60" width="50" height="22" rx="7" fill="#e0f6ff"/><path fill="B" d="M12 39H88V53H12Z"/><rect x="12" y="20" width="76" height="30" rx="10"/><path d="M39 42H61V57H39Z" fill="G"/><path d="M23 30H58" stroke="white" opacity=".7"/>'+star(50,70,8);break
 case 3:shape='<path d="M11 85Q54 88 86 31" stroke="#23bfa6" fill="none" stroke-width="5"/>'+leaf(53,63,13)+leaf(30,73,-24,'A')+leaf(46,81,78)+glint(80,23,1.2,'G')+glint(17,21,.8,'G');break
 case 4:shape='<g transform="rotate(-18 50 50)"><ellipse cx="50" cy="50" rx="42" ry="18" fill="none" stroke="#78401f" stroke-width="14"/><ellipse cx="50" cy="50" rx="42" ry="18" fill="none" stroke="G" stroke-width="9"/><ellipse cx="50" cy="47" rx="42" ry="18" fill="none" stroke="#fff6ba" stroke-width="2"/></g>'+star(64,60,22,'A')+star(24,26,10)+glint(82,17,.65,'G');break
 case 5:shape='<path d="M48 24Q7-12 12 36Q17 56 48 36Q88 59 88 30Q87-5 48 24Z"/><circle cx="50" cy="61" r="31" fill="G"/><path fill="none" d="M20 62Q50 52 80 62M50 75V91"/><circle cx="50" cy="72" r="6" fill="#713e28"/><path d="M30 50Q31 44 37 42" stroke="white" stroke-width="5"/>'+star(50,29,15);break
 case 6:shape='<g transform="rotate(32 50 50)"><rect x="30" y="12" width="40" height="77" rx="9"/><path d="M29 25H71V34H29ZM29 72H71V81H29Z" fill="G"/><ellipse cx="50" cy="14" rx="20" ry="8" fill="#ffebad"/><path d="M36 15Q49 6 62 15L53 18" stroke="#af6a35" fill="none"/>'+star(50,53,15)+'</g>'+glint(82,61,.8,'G');break
 case 7:shape='<path d="M9 80Q47 76 61 36Q52 85 9 80Z"/>'+star(61,35,26)+star(24,36,13,'A')+star(73,75,15,'A')+glint(39,48,.7)+glint(90,17,.8,'G');break
 case 8:shape='<path fill="G" d="M16 73 7 26 33 45 50 14 67 45 93 26 84 74Z"/><path d="M15 68Q50 60 85 68V82Q50 75 15 82Z" fill="G"/><circle cx="9" cy="26" r="6"/><circle cx="50" cy="13" r="6"/><circle cx="91" cy="26" r="6"/>'+gem(50,54)+glint(29,61,.6);break
 case 9:shape='<path d="M33 53L19 83 35 80 43 91 53 55 66 91 74 79 88 84 67 50Z"/><path d="M50 40Q4-7 7 35Q-1 85 50 53Q100 86 93 35Q94-7 50 40Z"/><path fill="none" stroke="#efffff" stroke-width="4" d="M18 32 43 45 18 50M82 32 57 45 82 50"/>'+gem(50,46);break
 case 10:shape='<path fill="G" d="M20 91V9H28V91Z"/><path d="M28 16Q73 2 94 45Q59 40 28 70Q39 42 28 16Z"/><path d="M36 22Q59 16 81 35" fill="none" stroke="#fffcd2"/><path fill="#fff" d="M18 87C0 86 3 68 18 70C26 52 47 66 46 75C68 73 60 93 46 90Z"/>'+star(54,36,12);break
 case 11:shape='<path d="M7 65Q43-4 88 23Q35 24 14 82Z" fill="V"/><path d="M7 65Q58 39 86 13L90 34Q42 90 7 65Z"/><path d="M12 65Q56 69 91 34L81 68Q50 90 12 65Z" fill="R"/>'+star(28,37,13)+glint(66,28,1)+glint(59,65,.9)+glint(73,84,.7,'G');break
 case 12:shape=leaf(50,42,56)+leaf(54,39,-50)+[ [30,51],[70,51],[50,71] ].map(([x,y])=>'<g transform="translate('+x+' '+y+')"><circle r="21" fill="V"/><path d="M-13-6Q-11-12-5-13" fill="none" stroke="white" stroke-width="5"/>'+glint(5,4,.55)+'</g>').join('');break
 case 13:shape='<path d="M48 30Q56 9 42 7" stroke="#91501f" fill="none" stroke-width="6"/>'+leaf(51,29,62).replace('rotate(62)','rotate(62) scale(.7)')+'<path fill="G" d="M34 39C39 19 62 17 67 43C71 56 91 61 79 82C68 97 23 96 17 75C12 58 30 57 34 39Z"/><path d="M27 69Q27 63 34 59" fill="none" stroke="white" stroke-width="6"/>'+glint(60,65,.7);break
 case 14:shape='<path d="M50 39Q22-2 11 34Q-4 75 49 92Q98 80 90 38Q84 4 50 39Z"/><path d="M15 57Q59 78 89 40L87 60Q61 82 25 74Z" fill="V"/>'+leaf(47,34,31).replace('rotate(31)','rotate(31) scale(.64)')+star(47,48,18)+glint(72,32,.65);break
 case 15:case 16:case 17:{
 const metal=['#ffdb8b','#d9efff','G'][i-15]
 shape='<rect x="8" y="22" width="84" height="65" rx="11" fill="'+(i===15?'B':'A')+'"/><path d="M10 36H90M10 68H90" fill="none" opacity=".4"/><path fill="'+metal+'" d="M17 22H27V87H17ZM73 22H83V87H73ZM7 46H93V56H7Z"/><rect x="38" y="43" rx="6" width="24" height="25" fill="G"/>'+(i===15?'<circle cx="50" cy="54" r="5" fill="#633d27"/>':i===16?star(50,53,13,'V'):gem(50,50)+glint(77,25,1)+glint(20,73,.7));break}
 case 18:shape='<path d="M36 17H64L61 35C95 51 95 94 50 94S5 51 39 35Z" fill="#e6f9ff"/><rect x="33" y="8" width="34" height="18" rx="5" fill="B"/><path d="M20 64Q37 47 57 61Q71 68 80 56Q92 89 50 90Q21 90 20 64Z" fill="V"/>'+star(45,65,16)+glint(72,45,.8,'G')+glint(25,42,.65,'G');break
 case 19:shape=star(50,49,41)+glint(45,42,1.2)+glint(82,17,.75,'G');break
 case 20:shape='<path fill="R" d="M50 87Q-7 49 15 23Q32 6 50 29Q70 5 87 25Q105 51 50 87Z"/>'+glint(31,35,.9);break
 default:throw Error('Invalid item')
 }
 return '<svg class="jewel" aria-hidden="true" viewBox="0 0 100 100"><defs>'+defs+'</defs><g fill="url(#'+uid+'a)" stroke="#543453" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">'+shape.replace(/="([AGLBRV])"/g,(_,v)=>'="url(#'+uid+v.toLowerCase()+')"')+'</g></svg>'
}
