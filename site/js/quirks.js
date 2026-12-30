// SPDX-License-Identifier: GPL-2.0-or-later
// "About Luminary": odd things inside the program that flew Apollo 11, and the people who wrote it. Researched and written by Claude, with the author's edits. Sources: SOURCES.md, "About Luminary".
const PAGE = `<style>#go .quirks .by{margin:18px 0 4px;padding-top:12px;border-top:1px solid #6d7478}.quirks figure{margin:4px 0 14px}.quirks img{display:block;width:100%;max-width:360px;height:auto}.quirks figcaption{max-width:360px;margin-top:5px;font-size:13px;line-height:1.4;color:#a9adac}.quirks p b{display:inline!important}.quirks .ln a{display:flex;align-items:center;min-height:44px;color:#9fd0ff;border-bottom:1px solid #ffffff22}</style><p>Luminary 099 is the program that ran in Eagle's computer when Apollo 11 landed. This game runs it too. The people who wrote it left notes for each other beside the instructions. The notes stayed on paper, and only the instructions went to the Moon, but the printed copy still has both.</p>
<h3>“Please crank the silly thing around”</h3>
<p>Eagle's landing radar had an antenna that could tilt. It had to be in its first position before the landing began, so Luminary checked. If the antenna seemed to be in the wrong place, the keypad showed code 500, which asked the crew to fix it. Here is the programmers' note beside that step:</p>
<pre tabindex="0"># ASTRONAUT: PLEASE CRANK THE
#            SILLY THING AROUND</pre>
<p>When the crew fixed it, they pressed PRO on the keypad, short for “proceed”. Luminary didn't take their word for it. This is the line that runs next, with its note:</p>
<pre tabindex="0">TCF    P63SPOT3
# PROCEED  SEE IF HE'S LYING</pre>
<p>TCF means “go to”, and P63SPOT3 is the spot in the program where the antenna check begins. So Luminary went back and checked the antenna again.</p>
<p>This really came up on Apollo 11. Code 500 appeared before the landing burn, even though the antenna switches were already set correctly. The crew flipped them anyway, and the code went away.</p>
<p class="src">Luminary 099, page 789. Don Eyles, “Tales from the Lunar Module Guidance Computer”.</p>
<h3>It could start over without dropping you</h3>
<p>Imagine your phone restarting in the middle of a call, and the call going on as if nothing had happened. Luminary was built to do that. As it worked, it kept saving its place. If something went wrong, it threw out its list of jobs, then picked up the important ones from the last saved place.</p>
<p>That is what happened during the famous 1201 and 1202 alarms. Each alarm was the computer running out of room and starting over, and Eagle kept flying the whole time.</p>
<p>The programmers even planned for a restart while the crew was hovering by hand. Say you have picked a falling speed of 3 feet per second. After a restart, Luminary sets up the hover again but leaves your 3 alone.</p>
<p class="src">Luminary 099, page 801. Don Eyles, as above.</p>
<h3>“Temporary, I hope hope hope”</h3>
<p>When you take over by hand near the ground, two of the first instructions tell Eagle to stop turning. Somebody wasn't happy with them. Each one has this note beside it:</p>
<pre tabindex="0"># TEMPORARY, I HOPE HOPE HOPE</pre>
<p>They were still there when Apollo 11 landed.</p>
<p class="src">Luminary 099, page 801.</p>
<h3>The gauges make you look too steady</h3>
<p>To save space, Luminary kept some speeds in very small storage spots and dropped whatever didn't fit. So the descent gauge and the drift cross both show less speed than you really have, by about 1 to 2 feet per second. When you are trying to touch down at 3, that matters.</p>
<p>The lesson “Fly on instruments” shows you both. Tap “Why?” there for the whole story.</p>
<p class="src">Luminary 099, pages 898 to 907, and measured in this game.</p>
<h3>The height gauge is partly a guess</h3>
<p>Luminary worked out Eagle's height once every two seconds. A gauge that jumped every two seconds would be hard to read. So in between, Luminary guessed: it took the last height and your falling speed, and worked out where you should be by now.</p>
<p>Height and falling speed also shared one connection to the gauges. Luminary sent them by turns: height, speed, height, speed, four messages a second.</p>
<p class="src">Luminary 099, pages 898 to 900.</p>
<h3>The throttle skips a range</h3>
<p>Most of the way down, Luminary runs the descent engine at full power. Later it drops to a little over half. It never picks anything in between, because the engine's nozzle wore away too fast between about 65 percent and full power.</p>
<p>So when Luminary wants, say, 80 percent, it can't have it. It stays at full power until it needs much less, then drops all at once. The crew waited for that moment. When it came, Aldrin called out “Throttle down”, and Armstrong said it was right on time.</p>
<p class="src">Luminary 099, pages 793 and 794. Don Eyles, as above.</p>
<h3>It looks at your switch once a second</h3>
<p>In the hover, each press of the descent switch changes your falling speed by 1 foot per second. Luminary doesn't act on each press right away. Once a second it counts the presses since its last look and changes your speed by that many. Press three times quickly, and all three count together.</p>
<p class="src">Luminary 099, page 816.</p>
<h3>“Burn, Baby, Burn”</h3>
<p>That is the real title of the part of Luminary that starts the engine. Once the antenna check is done, Luminary jumps to it with these lines:</p>
<pre tabindex="0">TC     POSTJUMP
# OFF TO SEE THE WIZARD ...
CADR   BURNBABY</pre>
<p>POSTJUMP moves to another part of the program, and BURNBABY is the part to move to. The note in the middle is the programmers having fun.</p>
<p>The words came from a radio DJ called Magnificent Montague, who shouted them over his hottest records. In 1965 they became the rallying cry of the Watts riots in Los Angeles. Peter Adler, one of the two people who wrote this part, remembered them from the news in 1967, when the activist H. Rap Brown was using them. “We might not have been out on the streets,” he wrote, “but we did listen to the news.” The other author, Don Eyles, traced the name back to Montague and 1965.</p>
<p>If you know the words from a song, it is probably “Disco Inferno” by the Trammps. That came out in 1976, seven years after the landing.</p>
<p class="src">Luminary 099, pages 731 and 789. Peter Adler, “Apollo 11 Program Alarms”, 1998. Don Eyles, in the Virtual AGC project's notes.</p>
<h3>Shakespeare, with the wrong address</h3>
<p>The crew told the computer what to do with a verb and a noun, such as “show” and “height”. So the programmers put this note in the keypad's part of the program:</p>
<pre tabindex="0"># IT WILL BE PROVED TO THY FACE
# THAT THOU HAST MEN ABOUT THEE
# THAT USUALLY TALK OF A NOUN AND
# A VERB, AND SUCH ABOMINABLE WORDS
# AS NO CHRISTIAN EAR CAN ENDURE
# TO HEAR.
#        HENRY 6, ACT 2, SCENE 4</pre>
<p>It is a real line from Shakespeare's play <i>Henry VI</i>, but the address is wrong. The line is in act 4, scene 7, of the play's second part.</p>
<p class="src">Luminary 099, pages 392 and 393, with the lines broken to fit. The mistake was spotted by the Virtual AGC project.</p>
<h3>The names they got away with</h3>
<p>Every part of Luminary needed a short name, so that other parts could jump to it. Nobody outside the team was likely to read them, and it shows.</p>
<p>When the 1202 alarm came up during the landing, the computer had run out of room. This is the path it took, by name:</p>
<pre tabindex="0">BAILOUT1
WHIMPER
ENEMA</pre>
<p>BAILOUT1 turns on the alarm light. WHIMPER does nothing but jump to ENEMA. ENEMA throws out the computer's list of jobs and starts it again, which is probably how it got its name. A note nearby warns other programmers to be careful with it:</p>
<pre tabindex="0"># DO NOT USE GOPROG2 OR ENEMA
# WITHOUT CONSULTING POOH PEOPLE</pre>
<p>The POOH people were probably the ones who looked after program 00, which is the one that runs when the computer has nothing else to do. Written down, P00 looks like “Pooh”.</p>
<p>There are more. POODOO handles a worse kind of trouble. MR.KLEAN and KLEENEX tidy up. WHOCARES fills a blank when the answer doesn't matter. ZERLINA and ELVIRA, who share their names with two women in Mozart's opera Don Giovanni, are storage spots used when you move the landing point.</p>
<p class="src">Luminary 099, pages 213, 216, 218, 1108, 1355 and 1383. Note split to fit.</p>
<h3>“Numero mysterioso”</h3>
<p>In the middle of the landing math there is a number with a joke beside it. It is made-up Italian or Spanish for “mysterious number”:</p>
<pre tabindex="0">GAINBRAK,1
# NUMERO MYSTERIOSO</pre>
<p>We looked it up, and it isn't so mysterious. It works like a switch, and it is only ever 1 or 0.</p>
<p>Imagine walking across a moving walkway to reach a door on the other side. You could plan your path around the way you are being carried. Or you could ignore that and just keep facing the door.</p>
<p>Luminary had the same choice about Eagle's sideways drift. During the long braking burn the number is 1, and Luminary plans for the drift. Once the landing site is in view the number is 0, and Luminary lines up on the landing point.</p>
<p>The reason was fuel. In that last part, the commander could move the landing point to one side. The designers found that Eagle used less fuel for that with a 0 than with a 1.</p>
<p>We found nothing that says who wrote the note, or why they found the number mysterious.</p>
<p class="src">Luminary 099, page 810. Allan Klumpp, “Apollo Lunar-Descent Guidance”, 1971, page 27.</p>
<h3>The abort that forgets to climb</h3>
<p>We found this one while making the game. If the throttle sticks at about a third and you press ABORT, Luminary works out how long the engine would need. The answer can be bigger than the 1,310 seconds its storage spot holds. Then it rolls over, like an old car's mileage counter going from 99999 back to 0.</p>
<p>For a moment, Luminary thinks you are almost in orbit, so it stops steering for height. Two seconds later the number is right again, but Luminary never goes back to climbing. You end up in an orbit only about 2 miles above the ground at its lowest.</p>
<p>We know of no flight where this happened. In this game it can turn up in the throttle failure, under “Fly with an emergency”, but only if the throttle sticks in just the wrong place.</p>
<p class="src">Luminary 099, pages 843, 847 and 855, and measured in this game.</p>
<h3>“Now look where you ended up”</h3>
<p>After touchdown, Luminary works out where on the Moon Eagle is standing and shows it on the keypad. The programmers' note beside that step is meant for the astronaut:</p>
<pre tabindex="0"># ASTRONAUT: NOW LOOK
#            WHERE YOU ENDED UP</pre>
<p class="src">Luminary 099, page 791.</p>
<h3>The people who wrote it</h3>
<p>Luminary was written at the Massachusetts Institute of Technology (MIT). The programmers wrote it out by hand, and then it was typed onto punched cards, one line to a card. By 1968 more than 400 people were working on the software for Apollo.</p>
<p><b>Margaret Hamilton</b> led the teams that wrote the programs for both Eagle and Columbia. She was the first programmer MIT hired for the project, and the first woman to program for it. You may have seen the 1969 photo of her beside a stack of printed programs as tall as she is. That stack was her teams' work.</p>
<figure><img src="manual/hamilton.webp" width="720" height="896" loading="lazy" alt="Margaret Hamilton smiling beside a stack of bound program printouts as tall as she is"><figcaption>Margaret Hamilton at MIT, 1969. Photo: Draper Laboratory, restored by Adam Cuerden. Public domain, from Wikimedia Commons.</figcaption></figure>
<p>Very little of the credit reached her at the time. NASA gave her an award in 2003, 34 years after the landing. Paul Curto, who put her name forward, said he “was surprised to discover she was never formally recognized for her groundbreaking work.” The photo spread online in the 2010s, and in 2016 she received the Presidential Medal of Freedom. Her daughter Lauren said she “went from nobody knowing who she was to suddenly everyone knowing who she was.”</p>
<p>She did all this in a field made up mostly of men. In 1960, a little over one in four American programmers were women. Dana Densmore, who worked on the landing software, said NASA “had a few women, and they kept them hidden. At the lab it was very different.”</p>
<p>Margaret Hamilton died on September 30, 2026. She was 90.</p>
<p class="ln"><a href="https://news.mit.edu/2026/margaret-hamilton-computing-pioneer-dies-1007" target="_blank" rel="noopener">MIT News: obituary</a><a href="https://airandspace.si.edu/stories/editorial/remembering-margaret-hamilton-through-her-own-words" target="_blank" rel="noopener">Smithsonian: her life in her own words</a><a href="https://www.npr.org/2026/10/08/nx-s1-5994972/margaret-hamilton-obituary-software-engineer-apollo" target="_blank" rel="noopener">NPR: obituary</a><a href="https://www.cnn.com/2026/10/07/science/nasa-apollo-margaret-hamilton-software" target="_blank" rel="noopener">CNN: obituary</a><a href="https://www.wbur.org/news/2026/10/09/margaret-hamilton-nasa-apollo-mit-software-engineering-obituary" target="_blank" rel="noopener">WBUR and the Associated Press: obituary</a><a href="https://news.mit.edu/2016/scene-at-mit-margaret-hamilton-apollo-code-0817" target="_blank" rel="noopener">MIT News: the story of the photo</a></p>
<h3>More of the team</h3>
<p><b>Hal Laning</b> worked out how the computer could juggle many jobs and always do the most important one first. That idea carried Eagle through the 1201 and 1202 alarms.</p>
<p><b>George Cherry</b> developed Luminary, and <b>Jim Kernan</b> ran the group that programmed Eagle's computer.</p>
<p><b>Allan Klumpp</b> designed the math that steers the landing. <b>Don Eyles</b> turned it into instructions for the computer. He and <b>Peter Adler</b> wrote “Burn, Baby, Burn”.</p>
<p><b>Dana Densmore</b> was a control supervisor for the landing software. <b>Saydean Zeldin</b> first wrote part of the program for engine burns, with <b>Richard Talayco</b>.</p>
<p><b>Phyllis Rye</b> worked with Hamilton on Apollo 8, and later on Luminary. <b>Elaine Denniston</b> typed the programmers' work onto cards, and was known for catching their mistakes.</p>
<p><b>Dan Lickly</b>, <b>Dick Battin</b>, <b>Fred Martin</b> and <b>Alex Kosmala</b> were among the leaders of the wider Apollo software work.</p>
<p>These names are also in the notes inside Luminary, or on the team's memos from before the landing. Some people signed with only a last name or initials, so that is all we have:</p>
<p>Jonathan D. Addelston, Rama M. Aiyawar, Alonso, R. R. Bairnsfather, Hugh Blair-Smith, C. Braunhardt, N. Brodeur, J. Connor, Bob Covelli, J. D. Coyne, Bob Crisp, Danforth, S. Davis, DeWitt, DeWolf, Fagin, Filene, Follett, Gauntt, Jane Goode, R. D. Goss, Mike Houston, Lowell G. Hull, T. James, J. E. Jones, Peter Kachmar, G. Kalan, Don Keene, Kilroy, Krause, Ain Laats, Lonske, A. Martorano, Bruce McCoy, R. Melanson, J. S. Miller, Eugene Muller, N. M. Neville, Edgar M. Oshika, Rhode, Bill Robertson, S. Rudnicki, J. A. Saponaro, George Schmidt, Craig Schulenberg, P. Shakir, J. Shillingford, Smith, Sturlaugson, W. H. Vandever, John Vella, Ken Vincent, Peter Volante, Peter Weissman and Craig Work.</p>
<p>With more than 400 people on the job, this list is far from complete. It also leaves out the women at the Raytheon factory who wove the finished programs into the computer's memory, wire by wire. We haven't found a list of their names.</p>
<p class="ln"><a href="https://www.astronomy.com/space-exploration/saydean-zeldin-guiding-apollos-engines/" target="_blank" rel="noopener">Saydean Zeldin: profile in Astronomy</a><a href="https://veteranfeministsofamerica.org/interview-with-dana-densmore/" target="_blank" rel="noopener">Dana Densmore: interview</a><a href="https://en.wikipedia.org/wiki/Elaine_Denniston" target="_blank" rel="noopener">Elaine Denniston: Wikipedia</a><a href="https://www.legacy.com/us/obituaries/bostonglobe/name/allan-klumpp-obituary?id=51959822" target="_blank" rel="noopener">Allan Klumpp: obituary</a><a href="https://www.doneyles.com/LM/Tales.html" target="_blank" rel="noopener">Don Eyles: his own story of the landing</a><a href="https://apollojournals.org/alsj/a11/a11.1201-pa.html" target="_blank" rel="noopener">Peter Adler: his own story of the alarms</a><a href="https://en.wikipedia.org/wiki/J._Halcombe_Laning" target="_blank" rel="noopener">Hal Laning: Wikipedia</a><a href="https://news.mit.edu/2009/apollo-vign-0717" target="_blank" rel="noopener">Hamilton, Kernan and Lickly remember July 20, 1969</a><a href="https://wehackthemoon.com/biographies" target="_blank" rel="noopener">Hack the Moon: more of the team</a></p>
<p class="src">MIT News, 2009, 2016, 2019 and 2026. Smithsonian, 2016 and 2026. CNN and WBUR, 2026. IBM, for the 1960 figure. Names from Luminary 099 and the memos kept by the Virtual AGC project.</p>
<p class="by">This entire page was researched and written by Claude, an AI made by Anthropic, with the author's edits.</p>`;
export function quirksPage(box) { const d = document.createElement('div'); d.className = 'nerdy quirks'; d.innerHTML = PAGE; box.append(d); }
