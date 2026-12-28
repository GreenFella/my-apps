// Each family has three settings and three reasoning steps of increasing
// difficulty. Keep the order fixed because the exercise IDs outlive a release.
const names = ['Dan', 'Jia', 'Eve', 'Sol', 'Ida', 'Leo', 'Kai', 'Rae', 'Max', 'Uma', 'Bea', 'Jay'];
const item = (title, prompt, ask, choices, why) => ({ title, prompt, ask, choices, why });
const list = values => values.slice(0, -1).join(', ') + ' and ' + values.at(-1);
const clock = min => Math.floor(min / 60) + ':' + String(min % 60).padStart(2, '0');
const cycle = (values, n) => values.slice(n).concat(values.slice(0, n));
const options = (answer, others) => [answer, ...others.filter(value => value !== answer)];
const counts = (...values) => [...new Set(values)].map(String);

function bank(prefix, families) {
  return Array.from({ length: 90 }, (_, i) => {
    const level = 1 + Math.floor(i / 30);
    const v = Math.floor(i / 10) % 3;
    const people = cycle(names, (i * 7 + level) % names.length).slice(0, 4);
    const card = families[i % 10](level, v, people);
    return { id: prefix + '-' + String(i + 1).padStart(3, '0'), level, ...card };
  });
}

const bulletList = lines => lines.map(line => '• ' + line).join('\n');

function alibi(level, v, people) {
  const [place, incident, task, titles] = [
    ['the pier', 'Someone stole a compass from a boat', 'open the case and take the compass',
      ['The theft at the pier', 'The missing compass', 'The dockside alibi']],
    ['the recording studio', 'Someone swapped a rare violin for a copy', 'switch the violins and repack the case',
      ['The violin switch', 'A copy in the case', 'The studio alibi']],
    ['the bakery', 'Someone copied a secret recipe', 'copy the recipe by hand',
      ['The bakery break-in', 'The secret recipe', 'The baker’s alibi']],
  ][v];
  const start = [538, 650, 465][v] + 11 * (level - 1);
  const walk = [7, 12, 9][v];
  const log = (times, verb) => bulletList(cycle(people.map((name, i) => `${name} ${verb} at ${clock(times[i])}.`), v + 1));
  const fastest = `It takes at least ${walk} minutes to walk from the inn to ${place}.`;
  if (level === 1) {
    const when = clock(start + walk);
    return item(titles[0],
      `At ${when} this morning, ${incident.toLowerCase()} at ${place}. All four suspects set out on foot from the same inn.\n\n` +
      `${fastest} The innkeeper saw each person leave and wrote down the time.\n\n` +
      log([0, 2, 1, 4].map(offset => start + offset), 'left'),
      `Who could have reached ${place} by ${when}?`, people,
      `Count back ${walk} minutes from ${when}. Anyone who left after ${clock(start)} would have arrived too late.\n\n` +
      `${people[0]} left at exactly ${clock(start)}. That gave them just enough time to get there. Everyone else left later.`);
  }
  const taskTime = 4 + v;
  const fastBy = level === 3 ? 5 + v : 0;
  const earliest = start + 2 * walk + taskTime;
  const arrivals = [0, -2, -5, -1].map(offset => earliest + fastBy + offset);
  return item(titles[level - 1],
    `${incident} at ${place} this morning. All four suspects left the inn on foot at ${clock(start)}. Each walked back to the inn later that morning.\n\n` +
    `${fastest} The walk back takes just as long. The thief needed at least ${taskTime} minutes to ${task}.\n\n` +
    (fastBy
      ? `The departure time is accurate. For the return times, the innkeeper used a clock that was ${fastBy} minutes fast. Here’s what the innkeeper wrote down.`
      : 'The innkeeper recorded when each suspect returned.') +
    '\n\n' + log(arrivals, 'returned'),
    'Which suspect had time to walk there, commit the crime and walk back?', people,
    `The two walks take at least ${walk * 2} minutes in total. Add ${taskTime} minutes at ${place} and the thief needs at least ${earliest - start} minutes. Starting at ${clock(start)}, the earliest they could get back is ${clock(earliest)}.\n\n` +
    (fastBy ? `At that moment, the innkeeper’s clock would read ${clock(arrivals[0])}. ` : '') +
    `Only ${people[0]} returned late enough. Everyone else was already back at the inn.`);
}

function layers(level, v) {
  if (level === 3) return [
    item('Four boats at the pier',
      'Four boats tied up at the same post, one at a time. Each crew laid its rope over the ropes already there. No one moved any of the ropes afterward.\n\n' +
      'The Gull’s rope lies on top of the Kite’s rope, but underneath the Swift’s. The harbor master remembers that the Tern arrived after the Gull and before the Swift.',
      'Which boat was the third to arrive?', ['Tern', 'Gull', 'Kite', 'Swift'],
      'The Kite was there before the Gull, and the Swift came after the Gull. The Tern arrived between the Gull and the Swift.\n\n' +
      'The Kite arrived first, followed by the Gull, then the Tern in third place and finally the Swift.'),
    item('The blue patch',
      'A restorer examines a painting under a microscope. Someone repaired a damaged spot with blue paint. The artist’s signature runs across the top of the blue patch, and a clear coat of varnish covers the signature.\n\n' +
      'Each layer was applied only once. A museum catalog contains three claims about the painting.',
      'Which claim contradicts the order of the layers?',
      ['The repair was made after the artist signed the painting.', 'The artist signed the painting after the repair.', 'The varnish was the last layer to be applied.'],
      'The signature sits on top of the blue paint, so the repair had to be there when the artist signed. The varnish went on afterward. The claim that the repair came after the signature gets the first two steps backward.'),
    item('The marked envelope',
      'An investigator examines a stamp and a label on an envelope. The label covers part of the stamp.\n\n' +
      'A continuous blue line runs from the envelope onto the stamp and passes underneath the label. A red line also runs from the envelope onto the stamp. It touches neither the blue line nor the label.',
      'Which of these events must have happened first?',
      ['Someone put the stamp on the envelope.', 'Someone drew the blue line.', 'Someone drew the red line.', 'Someone attached the label.'],
      'Both lines run across the edge of the stamp, so the stamp was already on the envelope when someone drew them. The label sits on top of the stamp too.\n\n' +
      'We can’t tell which line came first, but we know the stamp came before both lines and the label.'),
  ][v];
  const [setting, titles, marks] = [
    ['A detective finds overlapping tracks in the mud beside a pier.', ['Tracks in the mud', 'The second track'],
      ['a boot print', 'a cart rut', 'a paw print', 'a bike track']],
    ['A gallery owner finds traces of several spills on the floor.', ['The first spill', 'Layers on the gallery floor'],
      ['red paint', 'chalk dust', 'blue ink', 'green wax']],
    ['A collector is trying to work out which marks on an old poster were added first.', ['The collector’s poster', 'A poster changes hands'],
      ['a sticker', 'a stamp', 'a signature', 'a price tag']],
  ][v];
  const order = cycle(marks, level - 1).slice(0, level + 2);
  const named = order.map(mark => 'the ' + mark.replace(/^a /, ''));
  const clues = order.slice(1).map((_, i) => `The ${named[i + 1].slice(4)} lies on top of ${named[i]}.`);
  const noun = ['track', 'spill', 'mark'][v];
  return item(titles[level - 1],
    `${setting} Wherever two overlap, the newer ${noun} lies on top of the older one.\n\n` +
    bulletList(cycle(clues, 1)),
    `Which ${noun} came ${level === 1 ? 'first' : 'second'}?`, options(order[level - 1], order),
    `Read the layers from the bottom up. Since ${named[1]} covers ${named[0]}, ${named[0]} came first. ` +
    `Next came ${list(named.slice(1))}, in that order.`);
}

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function forgery(level, v) {
  const [place, record, titles] = [
    ['the zoo', 'feeding record', ['A zookeeper’s log', 'The feeding schedule', 'The May feeding round']],
    ['the lighthouse', 'inspection report', ['A lighthouse inspection', 'The keeper’s calendar', 'The spring inspection']],
    ['the theater', 'rehearsal pass', ['A backstage pass', 'The rehearsal calendar', 'Opening week']],
  ][v];
  const anchor = (level + 2 * v) % 7;
  const gap = (level + 1) * 7 + v + 2;
  const first = level === 1 ? 1 : 4 + v;
  const sign = level === 2 ? -1 : 1;
  const day = first + gap;
  const date = d => d <= 30 ? 'April ' + d : 'May ' + (d - 30);
  const source = date(sign > 0 ? first : day);
  const target = date(sign > 0 ? day : first);
  const answer = (anchor + sign * gap % 7 + 7) % 7;
  const offset = day > 30
    ? `From April ${first} to April 30 is ${30 - first} days. Add ${day - 30} more days to reach ${date(day)}, for a total of ${gap} days.`
    : `The two dates are ${day} − ${first} = ${gap} days apart.`;
  return item(titles[level - 1],
    `An investigator at ${place} suspects someone forged ${v === 1 ? 'an' : 'a'} ${record}. It says ${target} fell on a ${days[(answer + 1) % 7]}.\n\n` +
    `A calendar from the same year confirms that ${source} was a ${days[anchor]}.` + (day > 30 ? ' April has 30 days.' : ''),
    `What day of the week was ${target} that year?`,
    [0, 1, -1, 2].map(n => days[(answer + n + 7) % 7]),
    `${offset} That’s ${Math.floor(gap / 7)} full weeks and ${gap % 7} extra days.\n\n` +
    `Whole weeks bring you back to the same weekday. Start on ${days[anchor]} and count ${sign < 0 ? 'back' : 'forward'} ${gap % 7} days. That puts ${target} on a ${days[answer]}.`);
}

function testimony(level, v) {
  const cases = [
    [
      item('The bell in the cellar',
        'Someone rang the bell while the gate was locked. Only two people were inside the building at the time, the caretaker and the gardener.\n\n' +
        'To ring the bell, someone has to pull a rope in the cellar. A security camera shows the caretaker up on the roof the whole time the gate was locked.',
        'Who rang the bell?', ['The gardener', 'The caretaker', 'Someone outside'],
        'Whoever rang the bell had to be inside the building, down in the cellar. The camera places the caretaker on the roof, so the gardener was the only person who could have pulled the rope.'),
      item('The courier with the striped bag',
        'A witness saw the courier who delivered a parcel. The courier wore a blue coat and carried a striped bag.\n\n' +
        'Three couriers were working that day.\n\n' + bulletList([
          'Ivy wore a red coat and carried a striped bag.',
          'Ren wore a blue coat and carried a plain bag.',
          'Mo wore a blue coat and carried a striped bag.',
        ]),
        'Which courier matches both details the witness remembers?', ['Mo', 'Ivy', 'Ren'],
        'Ivy had the right bag, but the coat was red. Ren had the right coat, but the bag was plain. Mo was the only courier with both a blue coat and a striped bag.'),
      item('The torn ticket',
        'A theater prints the same two-digit seat number on both halves of every ticket. You find two pieces of one damaged ticket.\n\n' +
        'On the ticket itself, you can still read the last digit. It’s a 7. On the matching stub, the first digit is still visible. It’s a 4.',
        'Which seat did the ticket holder book?', ['47', '74', '44', '77'],
        'The stub tells you the number starts with 4. The other piece tells you it ends with 7. Since the number has exactly two digits, it must be 47.'),
    ],
    [
      item('The missing blue scarf',
        'A blue scarf has disappeared from the coatroom. One of three friends took it. You ask each of them what happened.\n\n' +
        bulletList(['Tess says, “Leo took it.”', 'Leo says, “Tess is wrong.”', 'Ari says, “Tess took it.”']) +
        '\n\nExactly two of the friends are telling the truth.',
        'Who took the scarf?', ['Tess', 'Ari', 'Leo'],
        'Leo denies exactly what Tess says. Whichever one you believe, one of them is telling the truth and the other is lying.\n\n' +
        'Two people told the truth, so Ari must be the second one. Ari says Tess took the scarf.'),
      item('Thunder on stage',
        'The audience heard a single clap of thunder during the play. The crew either played a recording or made the sound live on stage.\n\n' +
        'The technician says they played a recording. The director and an actor both say the crew made the sound live. Only one of the three people is right.',
        'How did the crew make the sound?', ['They played a recording.', 'They made the sound live.', 'Either explanation is possible.'],
        'If the crew made the sound live, both the director and the actor would be right. We know only one person got it right. That person must be the technician, who said the crew played a recording.'),
      item('Footprints in the greenhouse',
        'There are three ways into the greenhouse. After noon, anyone who comes through the east door leaves wet footprints. Anyone who comes through the west door leaves chalky footprints at any time of day. The third way in is through a hatch.\n\n' +
        'A visitor arrived in the afternoon and left no wet or chalky footprints.',
        'How did the visitor get into the greenhouse?', ['The hatch', 'The east door', 'The west door'],
        'The visitor would have left chalk on the floor at the west door. They arrived after noon, so the east door would have left a trail of water. With both doors ruled out, the hatch is the only way they could have come in.'),
    ],
    [
      item('The missing film reel',
        'One of the three projectionists took a reel of film. The thief is the only one lying. The other two are telling the truth.\n\n' +
        bulletList(['Mia says, “Noor took the reel.”', 'Noor says, “Pax took it.”', 'Pax says, “Noor is lying.”']),
        'Which projectionist took the reel?', ['Noor', 'Mia', 'Pax'],
        'Noor and Pax contradict each other, so one of them must be lying. Since there’s only one liar, Mia must be telling the truth.\n\n' +
        'Mia says Noor took the reel. That makes Noor the thief, which explains why Noor falsely blames Pax and why Pax says Noor is lying.'),
      item('Where did the kite go?',
        'A kite is hidden in one of three places. It could be in the loft, the shed or the van. You find three notes, but only one of them is true.\n\n' +
        bulletList(['“The kite isn’t in the loft.”', '“The kite is in the van.”', '“The kite isn’t in the shed.”']),
        'What can you say for certain about where the kite is hidden?',
        ['Two different hiding places are still possible.', 'It must be in the van.', 'It must be in the shed.', 'It must be in the loft.'],
        'Try each hiding place and count how many notes would be true.\n\n' +
        bulletList(['In the van, all three notes would be true.', 'In the loft, only the third note would be true.', 'In the shed, only the first note would be true.']) +
        '\n\nBoth the loft and the shed fit the clue. You would need more information to choose between them.'),
      item('The swapped portraits',
        'A gallery displays portraits of Ada, Ben and Chen. Each portrait has one nameplate, but someone has moved all three nameplates so that every portrait has the wrong name.\n\n' +
        'The person in the portrait labeled “Ben” is wearing glasses. Ada is the only one of the three who wore glasses.',
        'Whose portrait has the nameplate that says “Ada”?', ['Chen', 'Ben', 'Ada'],
        'The glasses tell us that Ada’s portrait has Ben’s nameplate. That leaves the portraits of Ben and Chen, and the two nameplates that say “Ada” and “Chen”.\n\n' +
        'Chen’s own nameplate can’t be on Chen’s portrait, so it must be on Ben’s. That leaves Ada’s nameplate for Chen’s portrait.'),
    ],
  ];
  return cases[level - 1][v];
}

function exchange(level, v, people) {
  const [a, b, c, d] = people;
  const [token, place, titles] = [
    ['brass key', 'outside the vault', ['The brass key', 'A meeting at the vault', 'Who brought the key?']],
    ['ticket', 'backstage', ['Backstage passes', 'A ticket changes hands', 'The original ticket holder']],
    ['wax seal', 'at the embassy', ['The embassy seal', 'An exchange at the embassy', 'Tracing the wax seal']],
  ][v];
  const swaps = [
    [[a, b], [b, c]],
    [[a, b], [c, d], [b, d]],
    [[c, d], [b, c], [a, b], [a, d]],
  ][level - 1];
  const reverse = level === 3;
  const known = people[(level + v - 1) % (level === 1 ? 3 : 4)];
  const steps = reverse ? [...swaps].reverse() : swaps;
  let holder = known;
  const trace = steps.map(([x, y]) => {
    if (holder !== x && holder !== y) {
      return `When ${x} and ${y} swap, the ${token} stays with ${holder}.`;
    }
    const other = holder === x ? y : x;
    const line = reverse ? `Before ${x} and ${y} swapped, ${other} had the ${token}.`
      : `When ${x} and ${y} swap, the ${token} goes from ${holder} to ${other}.`;
    holder = other;
    return line;
  });
  return item(titles[level - 1],
    `${level === 1 ? 'Three' : 'Four'} couriers meet ${place}. Each brings a sealed pouch. One of the pouches contains a ${token}. The couriers keep the pouches sealed throughout the meeting.\n\n` +
    'They make the following swaps in order.\n\n' +
    bulletList(swaps.map(([x, y], i) => `${['First', 'Second', 'Third', 'Fourth'][i]}, ${x} and ${y} swap pouches.`)) +
    (reverse ? `\n\nAfter the last swap, ${known} has the pouch with the ${token}.`
      : `\n\nBefore the first swap, ${known} has the pouch with the ${token}.`),
    reverse ? `Who brought the ${token} to the meeting?` : `Who has the ${token} after the last swap?`,
    options(holder, people.slice(0, level === 1 ? 3 : 4)),
    (reverse ? `Start with ${known} and undo the swaps one at a time, beginning with the last one.`
      : `Follow the pouch that starts with ${known}. It only changes hands when the person carrying it makes a swap.`) +
    '\n\n' + bulletList(trace) + `\n\n${holder} ${reverse ? 'brought' : 'ends up with'} the ${token}.`);
}

function shipment(level, v) {
  const [object, place, titles] = [
    ['coin', 'the mint', ['A suspicious batch of coins', 'A sealed box of coins', 'The scales at the mint']],
    ['tile', 'the palace workshop', ['Tiles for the mosaic', 'The mosaic shipment', 'The workshop scale']],
    ['bead', 'the market stall', ['The bead seller', 'A box of beads', 'A faulty scale at the market']],
  ][v];
  const real = [10, 50, 8][v];
  const delta = [2, 5, 3][v];
  const n = 6 + v * 2 + level;
  const count = v + level;
  const total = n * real - count * delta;
  const box = level === 1 ? 0 : 12 + v;
  const bias = level === 3 ? 4 + v : 0;
  const display = total + box + bias;
  const weigh = box
    ? `You weigh all ${n} ${object}s together in a box. The empty box weighs ${box} grams.`
    : `You put all ${n} ${object}s directly on the scale.`;
  const why = [];
  if (bias) why.push(`First, correct the scale reading. The full box actually weighs ${display} − ${bias} = ${display - bias} grams.`);
  if (box) why.push(`Take away the ${box} grams for the box itself. The ${object}s weigh ${total} grams.`);
  why.push(`If all ${n} ${object}s were genuine, they would weigh ${n} × ${real} = ${n * real} grams. The shipment is ${n * real} − ${total} = ${count * delta} grams lighter than that.`);
  why.push(`Each fake ${object} weighs ${delta} grams less than a genuine one. Divide the missing weight by ${delta} to get ${count * delta} ÷ ${delta} = ${count} fake ${object}${count === 1 ? '' : 's'}.`);
  return item(titles[level - 1],
    `A shipment of ${n} ${object}s arrives at ${place}. You suspect the shipment contains fakes. A genuine ${object} weighs ${real} grams and a fake weighs ${real - delta} grams.\n\n` +
    `${weigh} The scale shows ${display} grams.` +
    (bias ? ` Later, you learn that the scale always reads ${bias} grams too high.` : ''),
    `How many of the ${object}s in this shipment are fake?`, counts(count, count + 1, count - 1, count + 2),
    why.join('\n\n'));
}

function evidence(level, v, people) {
  const [a, b, c, d] = people;
  const [incident, action, clues, titles] = [
    ['Someone replaced a gem in a museum display with a glass copy.', 'make the switch',
      ['knew the alarm code', 'had a security pass', 'worked that day'],
      ['A glass copy', 'The museum’s staff records', 'The gem in the display case']],
    ['Someone changed the race results before the judges announced them.', 'change the results',
      ['entered the judges’ tent', 'carried a radio', 'signed in at the start of the race'],
      ['Trouble at the finish line', 'Inside the judges’ tent', 'The disputed race results']],
    ['Someone moved a warning buoy away from a dangerous reef.', 'move the buoy',
      ['rented a boat', 'had the right tools', 'went out to sea that day'],
      ['The drifting buoy', 'A trip out to sea', 'The harbor patrol']],
  ][v];
  const sets = [
    [[a,b],[b,c]],
    [[a,b,d],[b,c,d],[a,c,d]],
    [[a,b,c],[b,c,d],[c,d,a]],
  ][level - 1];
  const target = [b, d, c][level - 1];
  const report = sets.map((group, i) => {
    if (level === 3 && i !== v) {
      const sole = people.find(p => !group.includes(p));
      return `Everyone except ${sole} ${clues[i]}.`;
    }
    return `Only ${list(cycle(group, v % group.length))} ${clues[i]}.`;
  });
  const pool = people.slice(0, level === 1 ? 3 : 4);
  const survivors = pool.filter(p => sets[0].includes(p) && sets[1].includes(p));
  const why = level === 1
    ? `The first clue narrows the search to ${a} and ${b}. Of those two, only ${b} ${clues[1]}. That rules out ${a} and leaves ${b}.`
    : `Start with the people who ${clues[0]}. Keep only those who also ${clues[1]}. That leaves ${list(survivors)}.\n\n` +
      `Now check the last clue. Of those two, only ${target} ${clues[2]}.`;
  return item(titles[level - 1],
    `${incident} Investigators have narrowed it down to ${list(cycle(pool, 1))}.\n\n` +
    `To ${action}, the culprit had to meet ${level === 1 ? 'both' : 'all three'} conditions listed below.\n\n` +
    bulletList(report), 'Which suspect meets every condition?', options(target, pool), why);
}

function missing(level, v) {
  const [thing, place, titles] = [
    ['tickets', 'a theater box office', ['Missing tickets', 'The canceled tickets', 'The box office audit']],
    ['receipts', 'a hotel reception desk', ['The missing receipts', 'A gap in the records', 'The night clerk’s count']],
    ['luggage labels', 'an airport check-in desk', ['The missing labels', 'Labels set aside', 'The damaged roll']],
  ][v];
  const first = 81 + v * 37 + level * 4;
  const n = 25 + v + level * 7;
  const last = first + n - 1;
  const stolen = 4 + v + level;
  const excluded = level === 1 ? 0 : 3 + v;
  const torn = level === 3 ? 2 + v : 0;
  const present = n - stolen - excluded - torn;
  const text = [`The staff at ${place} opened a new roll of ${thing} numbered from ${first} to ${last}. Each number appeared exactly once, with no gaps.`];
  if (excluded) {
    text.push(`Staff canceled and removed the ${thing} numbered ${first + 10} through ${first + 9 + excluded}.` +
      (torn ? ` A further ${torn} ${thing} were damaged and had to be thrown away.` : ''));
  }
  text.push(`When the manager checked the roll, only ${present} ${thing} remained. ${excluded ? 'A thief had taken the rest of the missing ' + thing + '.' : 'A security camera shows that a thief took the rest.'}`);
  return item(titles[level - 1], text.join('\n\n'),
    `How many ${thing} were stolen?`, counts(stolen, stolen - 1, stolen + 1, stolen + (excluded || 2)),
    `Count the first and last numbers as well as all the numbers in between. The roll started with ${last} − ${first} + 1 = ${n} ${thing}. ` +
    `There are ${present} left, so ${n - present} are missing.\n\n` +
    (excluded
      ? `The canceled numbers run from ${first + 10} to ${first + 9 + excluded}, which accounts for ${excluded} ${thing}. ` +
        (torn ? `Another ${torn} were damaged. ` : '') +
        `That leaves ${n - present} − ${excluded}${torn ? ' − ' + torn : ''} = ${stolen} stolen ${thing}.`
      : `All ${stolen} missing ${thing} were stolen.`));
}

function routes(level, v) {
  if (level === 1) return [
    item('The raised drawbridge',
      'A messenger reached the other side of the castle moat without getting wet. There are only three ways across. You can walk over the drawbridge, take a boat or use a tunnel under the moat.\n\n' +
      'The guards had raised the drawbridge for the night, and the only boat had already left.',
      'How did the messenger cross the moat?', ['The tunnel', 'The bridge', 'The boat'],
      'The messenger couldn’t walk across the raised bridge or take a boat that was already gone. The only route still open was the tunnel.'),
    item('The missing room service tray',
      'A hotel porter collected a tray on the third floor. The elevator camera shows the porter taking it up two floors, then down one floor.\n\n' +
      'At that last stop, the porter left the tray in the hallway. Nobody has moved it since.',
      'On which floor will you find the tray?', ['Floor 4', 'Floor 2', 'Floor 5'],
      'The porter went up two floors from the third to the fifth. Going down one floor from there puts the tray on the fourth floor.'),
    item('The noon departure',
      'A traveler left Oak Station at noon on an eastbound train. Only two trains left at noon that day, a local train and an express train.\n\n' +
      'The station timetable shows that the local train headed west.',
      'Which train did the traveler take?', ['The express', 'The local', 'Either train could fit'],
      'The local train went west, but the traveler headed east. Since the express was the only other train to leave at noon, the traveler must have been on it.'),
  ][v];
  const [start, end, gates, titles] = [
    ['the castle treasury', 'the moat', ['Tower', 'Hall', 'Garden'], ['Escape from the castle', 'A delay at the castle']],
    ['a hotel room', 'the street', ['Lobby', 'Bar', 'Garage'], ['The hotel escape', 'The hotel security check']],
    ['the ticket office', 'the platform', ['Cafe', 'Kiosk', 'Tunnel'], ['A dash for the train', 'The station checkpoint']],
  ][v];
  const n = v + 3 * level;
  const mins = [4 + n, 6 + n, 8 + n];
  const last = [7, 2, 1];
  const target = (level - 1 + v) % 3;
  const delay = level === 3 ? 2 : 0;
  const times = mins.map((m, i) => m + last[i] + (i === 1 ? delay : 0));
  const paths = gates.map((gate, i) =>
    `The ${gate} route takes ${mins[i]} minutes to reach the checkpoint and ${last[i]} more ${last[i] === 1 ? 'minute' : 'minutes'} to reach ${end}.`);
  const totals = gates.map((gate, i) =>
    `The ${gate} route takes ${mins[i]} + ${last[i]}${i === 1 && delay ? ' + 2' : ''} = ${times[i]} minutes.`);
  return item(titles[level - 2],
    `A thief got from ${start} to ${end} in exactly ${times[target]} minutes. The cameras show the start and finish but don’t show which of three routes the thief took.\n\n` +
    'Each route passes through one checkpoint. Investigators know exactly how long each part of the walk takes.\n\n' +
    bulletList(cycle(paths, 1)) +
    (delay ? `\n\nAnyone using the ${gates[1]} route must also stop for a 2-minute search at the checkpoint. The travel times above exclude this stop. There were no other delays.` :
      '\n\nThe thief made no stops along the way.'),
    `Which route did the thief take?`, options(gates[target], gates),
    'Add the two parts of each journey.' + (delay ? ` Include the extra 2 minutes for the search on the ${gates[1]} route.` : '') +
    '\n\n' + bulletList(totals) + `\n\nOnly the ${gates[target]} route matches the time on the cameras.`);
}

function serial(level, v) {
  const [place, title, titles] = [
    ['at the swimming pool', 'locker', ['A note by the pool', 'The lost locker number', 'The pool attendant’s clues']],
    ['on a ferry', 'cabin', ['The ferry cabin', 'A missing cabin number', 'Clues from the ferry']],
    ['at an art school', 'studio', ['The art school mystery', 'The studio number', 'A painter’s clues']],
  ][v];
  const first = 3 + (level + 2 * v) % 5;
  const code = (a, b, c) => String(100 * a + 10 * b + c);
  const middle = first - 2;
  const total = [9, 8, 7][v];
  const last = total - middle;
  const answer = code(first, middle, last);
  const decoys = [code(first, middle + 1, last - 1), code(first - 1, middle, last), code(first, middle, last + 1)];
  const clues = [
    level === 1 ? `The first digit is ${first}.` : `The three digits add up to ${first + total}.`,
    level === 3 ? `The last two digits add up to ${total}.` : `The last digit is ${last}.`,
    'The middle digit is two less than the first digit.',
  ];
  const reasons = [
    `You know the first digit is ${first} and the last digit is ${last}. Subtract 2 from ${first} to get the middle digit, ${middle}.`,
    `Subtract the last digit, ${last}, from ${first + total}. The first two digits must add up to ${first + middle}.\n\n` +
      `Start by splitting ${first + middle} evenly into ${middle + 1} and ${middle + 1}. Add one to the first digit and subtract one from the second. You get ${first} and ${middle}, two digits that differ by two and still add up to ${first + middle}.`,
    `The three digits add up to ${first + total}. The last two account for ${total} of that, so the first digit is ${first + total} − ${total} = ${first}.\n\n` +
      `The middle digit is two less, which gives ${middle}. The last two digits have to add up to ${total}, so the last digit is ${total} − ${middle} = ${last}.`,
  ];
  return item(titles[level - 1],
    `You’re looking for a missing bag ${place}. A witness saw someone leave it in a ${title} with a three-digit number. The witness remembers three things about the number.\n\n` +
    bulletList(clues), `Which ${title} should you check?`, [answer, ...decoys],
    `${reasons[level - 1]}\n\nThe ${title} number is ${answer}.`);
}

export const detective = bank('detective', [
  alibi, layers, forgery, testimony, exchange, shipment, evidence, missing, routes, serial,
]);


function ranking(level, v, people) {
  const [a, b, c, d] = people;
  const pool = level === 1 ? [a, b, c] : people;
  const participants = list(cycle(pool, 1));
  const rank = (v + level) % pool.length;
  const person = pool[rank];
  const ordinal = rank === pool.length - 1 ? 'last' : ['first', 'second', 'third'][rank];
  const height = ordinal === 'last' ? 'shortest' : ordinal === 'first' ? 'tallest' : ordinal + '-tallest';
  const [title, setup, relation, question, conclusion] = [
    [['The climbing club photo', 'Standing in line', 'The shortest climber'][level - 1],
      `${participants} are lining up for a climbing club photo. They stand in order from tallest to shortest. No two climbers are the same height.`,
      'is taller than', `Who is the ${height} climber?`, `${person} is the ${height} climber.`],
    [['The piano recital', 'The missing program', 'The opening solo'][level - 1],
      `${participants} each play one solo at a piano recital. Their names are missing from the program, but you know a few things about the order in which they play.`,
      'plays before', `Who plays ${ordinal} at the recital?`, `${person} plays ${ordinal}.`],
    [['Race to the jetty', 'The winner at the pier', 'The finishing order'][level - 1],
      `${participants} race to the end of a jetty. They all finish and there are no ties. A spectator remembers part of the finishing order.`,
      'finishes ahead of', `Who finishes ${ordinal} in the race?`, `${person} finishes ${ordinal}.`],
  ][v];
  const ahead = (x, y) => `${x} ${relation} ${y}.`;
  const clues = [
    [ahead(a, b), ahead(b, c)],
    [ahead(a, c), ahead(c, d), `${b} comes immediately after ${a}.`],
    [`${c} comes immediately after ${b}.`, ahead(a, b),
      `${d} isn’t first and doesn’t come between ${a} and ${b}.`],
  ][level - 1];
  const reasoning = [
    `${a} comes before ${b}, and ${c} comes after ${b}. That puts ${b} in the middle, with ${a} first and ${c} last.`,
    `The clues tell us that ${a} comes before ${c}, who comes before ${d}. To put ${b} immediately after ${a}, we have to place ${b} between ${a} and ${c}.`,
    `Keep ${b} and ${c} together, with ${b} first in that pair. Put ${a} ahead of the pair.\n\n${d} cannot go before ${a} or between ${a} and ${b}. The pair must stay together, so ${d} has to come after ${c}.`,
  ][level - 1];
  return item(title,
    logicClues(setup, cycle(clues, v % clues.length)), question, options(person, pool),
    `${reasoning}\n\nThe full order is ${list(pool)}. ${conclusion}`);
}

function logicClues(setup, clues) {
  return setup + '\n\n' + bulletList(clues);
}

function categories(level, v) {
  if (v === 0) return [
    item('Blue flowers in the shade',
      logicClues('A gardener is sorting plants by flower color, where they grow and how rare they are. She makes two observations about her garden.', [
        'Every plant with blue flowers grows in the shade.',
        'None of the plants that grow in the shade are rare.',
      ]),
      'Which statement must be true in this garden?',
      ['No plant with blue flowers is rare.', 'Every plant in the shade has blue flowers.', 'All the rare plants grow in the shade.'],
      'Imagine picking out a plant with blue flowers. The first clue tells you that it grows in the shade. The second tells you that nothing growing there is rare.\n\nIt follows that no plant with blue flowers in this garden can be rare.'),
    item('A rare find',
      logicClues('A gardener is looking for a rare plant to put in a shady corner. The plant list gives two clues.', [
        'Every plant in the garden that has blue flowers grows in the shade.',
        'Some plants with blue flowers are rare.',
      ]),
      'Which statement about the plants must be true?',
      ['Some rare plants grow in the shade.', 'All the rare plants have blue flowers.', 'All the plants in the shade are rare.'],
      'Pick one of the rare plants with blue flowers. The first clue says that every plant with blue flowers grows in the shade, so your plant must grow there too.\n\nThat gives us at least one rare plant that grows in the shade. The clues don’t tell us what color flowers the other rare plants have or whether every plant in the shade is rare.'),
    item('The garden log',
      logicClues('A gardener records which plants have blue flowers, which grow in the shade and which are rare. A plant can appear on more than one list.', [
        'Some of the plants in the shade have blue flowers.',
        'None of the plants that grow in the shade are rare.',
        'Some of the rare plants have blue flowers.',
      ]),
      'What can you be sure of from these records?',
      ['At least two different plants have blue flowers.', 'Every plant with blue flowers is rare and grows in the shade.', 'There are more rare plants than plants growing in the shade.'],
      'We know of a plant in the shade with blue flowers. We also know of a rare plant with blue flowers.\n\nCould both records describe the same plant? Nothing growing in the shade is rare, so the records have to describe two different plants. Both of them have blue flowers.'),
  ][level - 1];
  if (v === 1) return [
    item('The lighthouse rule',
      'At a lighthouse, a warning lamp flashes every time the foghorn sounds. A continuous video recording shows that the lamp stayed dark all day today.',
      'What does the recording tell you about the lighthouse today?',
      ['The horn never sounded today', 'The lamp is broken', 'There was thick fog today'],
      'If the horn had sounded even once, the camera would have caught the lamp flashing. The recording covers the entire day and shows no flash, so the horn never sounded.\n\nThe rule gives no information about the weather or the condition of the lamp.'),
    item('Two shifts',
      logicClues('Eleven guards work at a museum. Every guard works at least one of the two shifts, and some guards work both.', [
        'Eight guards work the day shift.',
        'Six guards work the night shift.',
      ]),
      'How many guards work both shifts?',
      ['3', '2', '5', '6'],
      'Counting the names on the two shift lists gives 8 + 6 = 14 entries. There are only 11 guards.\n\nEach guard who works both shifts adds one extra entry by appearing on both lists. Subtract the number of guards from the number of entries. That gives 14 − 11 = 3 guards who work both shifts.'),
    item('Lunar archive',
      logicClues('An archivist is sorting files from a lunar expedition. Here is what the archivist knows about the collection.', [
        'Every sealed file is blue.',
        'Some of the blue files are maps.',
        'No map belongs to the public collection.',
        'Every file outside the public collection has a number.',
      ]),
      'Which statement must be true about the files?',
      ['Some numbered files are blue', 'Some maps are sealed', 'Every blue file has a number', 'Every numbered file is sealed'],
      'Start with one of the blue maps. Maps are outside the public collection, so this map must have a number. That gives us a numbered file that is blue.\n\nA sealed file must be blue, but a blue file could be unsealed. We also do not know whether the other blue files are public.'),
  ][level - 1];
  return [
    item('Which tray?',
      'A bakery allows only red trays in its oven. Noa sees three trays on the counter, one blue, one yellow and one red. One of them just came out of the oven. The baker followed the rule.',
      'Which tray just came out of the oven?',
      ['The red tray', 'The yellow tray', 'The blue tray'],
      'The baker could not have put the blue or yellow tray in the oven. Since one of the three trays did come out of the oven, it must have been the red one.'),
    item('The night crew',
      logicClues('You’re checking who’s on duty for a night flight. The airline gives you three clues.', [
        'Every pilot carries a badge.',
        'Only members of the crew carry badges.',
        'Some crew members are cooks.',
      ]),
      'Which conclusion is certain?',
      ['Every pilot is a crew member', 'Every cook carries a badge', 'Some pilots are cooks'],
      'Every pilot has a badge. Since anyone with a badge must be a crew member, every pilot belongs to the crew.\n\nWe know some crew members are cooks. We don’t know whether any of those cooks are pilots or whether they carry badges.'),
    item('The last bus',
      logicClues('Lila always follows the same two rules when deciding how to get to work.', [
        'If the train is delayed, she takes the bus.',
        'Whenever she takes the bus, she buys a ticket that day or uses her pass.',
      ]) + '\n\nToday she didn’t buy a ticket or use her pass.',
      'Which statement about today must be false?',
      ['The train was delayed.', 'Lila rode the train.', 'Lila stayed home.'],
      'If Lila had taken the bus, she would have bought a ticket or used her pass. She did neither, so she didn’t take the bus.\n\nA train delay would have meant a bus ride, so we know the train wasn’t delayed. We still can’t tell whether Lila rode the train or stayed home.'),
  ][level - 1];
}

function transfer(level, v, [a, b]) {
  const [scene, unit] = [
    ['collect shells on the beach', 'shell'],
    ['compare their sticker collections', 'sticker'],
    ['count their marbles after a game', 'marble'],
  ][v];
  const moved = 2 + level + 2 * v;
  const base = 5 + 3 * v;
  const share = base + moved;
  const start = base + 2 * moved;
  const together = `${a} and ${b} ${scene}.`;
  const gift = `${a} gives ${moved} ${unit}s to ${b}.`;

  if (level === 1) return item(['Shells on the shore', 'The sticker collection', 'Marbles in the playground'][v],
    `${together} ${a} has ${start} ${unit}s, and ${b} has ${base}. Then ${a} gives one ${unit} to ${b}.`,
    `How many more ${unit}s does ${a} have than ${b} now?`,
    counts(2*moved-2, 2*moved, 2*moved-1, 2*moved+1),
    `${a} gives away one ${unit}, leaving ${start - 1}. ${b} gains that ${unit} and now has ${base + 1}.\n\nCompare the new totals. The difference is ${start - 1} − ${base + 1} = ${2*moved - 2} ${unit}s.`);

  if (level === 2) return item(['Sharing the shells', 'Two matching albums', 'Splitting the marbles'][v],
    `${together} Between them, they have ${2*share} ${unit}s.\n\n${gift} Now they both have the same number of ${unit}s.`,
    `How many ${unit}s did ${a} have before the gift?`,
    counts(start, base, share, start+1),
    `The gift changes who owns the ${unit}s, but the total is still ${2*share}. After the gift, each person has ${2*share} ÷ 2 = ${share} ${unit}s.\n\nTo find what ${a} started with, add back the ${moved} ${unit}s that ${a} gave away. That gives ${share} + ${moved} = ${start} ${unit}s.`);

  return item(['Two piles of shells', 'Trading stickers', 'Twice as many marbles'][v],
    `${together} They have ${3*share} ${unit}s in all.\n\n${gift} After that, ${b} has twice as many ${unit}s as ${a}.`,
    `How many ${unit}s did ${b} have before the gift?`,
    counts(2*share-moved, 2*share, 2*share+moved, share),
    `Picture the final collections as three equal piles. ${a} has one pile and ${b} has two. Each pile contains ${3*share} ÷ 3 = ${share} ${unit}s.\n\nTogether, ${b}’s two piles contain ${2*share} ${unit}s. That includes the ${moved} that ${a} gave away, so ${b} started with ${2*share} − ${moved} = ${2*share - moved} ${unit}s.`);
}

function rotation(level, v, people) {
  const [a, b, c, d] = people;
  const [title, activity] = [
    [['The last slice', 'Trading seats over pizza', 'Passing the pizza'][level - 1], 'share a pizza'],
    [['Game night', 'A new seat at the game', 'Two swaps at the game table'][level - 1], 'play a board game'],
    [['Tea for four', 'A change at teatime', 'Musical chairs over tea'][level - 1], 'have tea together'],
  ][v];
  const setup = `${list(cycle(people, 1))} sit down to ${activity}. They take four equally spaced seats around a circular table.`;
  const clues = [
    `${a} starts directly across from ${c}.`,
    `${b} starts in the next seat clockwise from ${a}.`,
  ];
  if (level > 1) clues.push(`${a} and ${d} then swap seats.`);
  if (level === 3) clues.push('The two people who stayed in their original seats now swap with each other.');

  const afterSwap = [d, b, c, a];
  const final = level === 1 ? people : level === 2 ? afterSwap : [d, c, b, a];
  const index = v + 1;
  const target = final[(index + v + 1) % 4];
  const reference = final[index];
  const relation = ['in the next seat clockwise from', 'directly across from', 'in the next seat counterclockwise from'][v];
  const initial = `Start at ${a}’s chair and go clockwise. ${b} is next, then ${c} in the seat across from ${a}. That leaves the fourth chair for ${d}.`;
  const changes = [
    '',
    `After ${a} and ${d} trade places, the clockwise order from that same chair is ${list(afterSwap)}.`,
    `After the first swap, the clockwise order is ${list(afterSwap)}. ${b} and ${c} have stayed put so far. When they trade places, the order becomes ${list(final)}.`,
  ][level - 1];
  const finish = [
    `Go one seat clockwise from ${reference} and you reach ${target}.`,
    `The opposite seat is two places around the table. From ${reference}, move past ${final[(index + 1) % 4]} to reach ${target}.`,
    `Going counterclockwise means moving back one place in that order. Just before ${reference} comes ${target}.`,
  ][v];
  return item(title,
    logicClues(setup, clues),
    `Who ${level === 1 ? 'sits' : 'ends up'} ${relation} ${reference}?`,
    options(target, people), [initial, changes, finish].filter(Boolean).join('\n\n'));
}

function teams(level, v, people) {
  const [a, b, c, d] = people;
  const [title, setting] = [
    [['Pottery class', 'A potter’s day off', 'Partners at the kiln'][level - 1], 'Only two students can fire their pots in the kiln today.'],
    [['Canoe camp', 'One paddler short', 'Choosing a canoe team'][level - 1], 'The camp has one canoe available for the afternoon. It needs two paddlers.'],
    [['Dance rehearsal', 'The absent dancer', 'Casting the duet'][level - 1], 'The dance instructor needs two dancers for a duet at tonight’s rehearsal.'],
  ][v];
  const setup = `${setting} The instructor must choose a pair from ${list(cycle(people, 2))}.`;
  const requires = (x, y) => `If the instructor picks ${x}, the other person must be ${y}.`;
  const absent = `${d} is away today.`;
  const clues = [
    [`${a} must be one of the two people chosen.`, `${c} cannot pair up with ${a}.`, absent],
    [requires(a, b), requires(c, d), absent],
    [requires(a, b), `The instructor must choose either ${a} or ${c}, but can’t choose both.`, requires(c, a)],
  ][level - 1];
  const reasoning = [
    `${a} already has a place. ${c} cannot be ${a}’s partner, and ${d} is away. That leaves just ${b} for the second place.`,
    `${d} is away, so ${c} cannot have the required partner. That rules out both ${c} and ${d}.\n\nThe only two people left are ${a} and ${b}. Choosing them together satisfies ${a}’s condition.`,
    `Suppose the instructor picks ${c}. That would mean picking ${a} too, even though the rules forbid putting those two together.\n\nThe instructor still has to choose one of them, so ${a} gets a place. That makes ${b} the only possible partner.`,
  ][level - 1];
  return item(title,
    logicClues(setup, cycle(clues, v)), 'Which pair can the instructor choose while following every rule?',
    [`${a} and ${b}`, `${a} and ${c}`, `${b} and ${d}`, `${c} and ${d}`],
    reasoning);
}

const compass = ['north', 'east', 'south', 'west'];
function turns(level, v) {
  const [title, setup, object] = [
    [['The brass arrow', 'A shift in the wind', 'Which way did the arrow point?'][level - 1], 'A gust of wind spins the brass arrow on a weather vane.', 'arrow'],
    [['Factory reset', 'The robot’s test run', 'Resetting the robot'][level - 1], 'A factory robot turns in place while it runs a test.', 'robot'],
    [['Hidden garden', 'The turning sprinkler', 'The first spray of water'][level - 1], 'A garden sprinkler rotates in a series of short bursts.', 'sprinkler'],
  ][v];
  const start = v + 1;
  const rotations = [[1, 1], [-1, 2], [2, 1]][v];
  if (level === 2) rotations.push(v === 0 ? -1 : 1, v === 2 ? 2 : 1);
  if (level === 3) rotations.unshift(-1, 2, v === 0 ? 2 : 1);
  const reverse = level === 3;
  const initial = reverse ? (start + rotations.reduce((sum, r) => sum + r, 0) + 4) % 4 : start;
  const direction = compass[initial];
  const describe = r => Math.abs(r) === 2 ? 'half a turn' :
    'a quarter turn ' + (r === 1 ? 'clockwise' : 'counterclockwise');
  const moves = rotations.map(r => `It makes ${describe(r)}.`);
  const prompt = `${setup} The ${object} ${reverse ? 'finishes' : 'starts'} facing ${direction}. These are the turns in the order they happen.`;
  const steps = reverse ? [...rotations].reverse().map(r => -r) : rotations;
  let facing = initial;
  const trace = steps.map(turn => {
    const previous = compass[facing];
    facing = (facing + turn + 4) % 4;
    const change = describe(turn);
    return `${change[0].toUpperCase() + change.slice(1)} from ${previous} leaves you facing ${compass[facing]}.`;
  });
  const explanation = reverse
    ? `Start at the final direction, ${direction}, and undo the turns from last to first. Reverse each quarter turn. A half turn always takes you to the opposite direction.`
    : `Start facing ${direction}. On a compass, a quarter turn moves between neighboring directions. A half turn takes you to the opposite direction.`;
  return item(title,
    logicClues(prompt, moves),
    `Which direction ${reverse ? 'was' : 'is'} the ${object} facing ${reverse ? 'before the first turn' : 'after the last turn'}?`,
    options(compass[facing], compass),
    logicClues(explanation, trace) + `\n\nSo the ${object} ${reverse ? 'started' : 'finishes'} facing ${compass[facing]}.`);
}

function guarantee(level, v) {
  const [container, things] = [
    ['paintbox', 'pencils'],
    ['jar', 'sweets'],
    ['craft drawer', 'beads'],
  ][v];
  const colors = 3 + v;
  const limit = colors + level;
  const setup = `The ${container} holds ${things} in ${colors} different colors, including red. There are ${limit} ${things} of each color.\n\nYou take one ${things.slice(0, -1)} at a time without looking. You keep everything you take out.`;

  if (level === 1) return item(['Matching pencils', 'Sweets from a jar', 'A pair of beads'][v], setup,
    `What is the minimum number of ${things} you need to take to guarantee two of the same color?`,
    counts(colors+1, 2, colors, colors+2),
    `Your first ${colors} ${things} could all be different colors. You would have one of every color and still have no pair.\n\nThe next one has to match a color you already have. That makes ${colors + 1} the smallest number that guarantees a pair.`);

  if (level === 2) {
    const other = (colors-1)*limit;
    return item(['Two red pencils', 'Two red sweets', 'Two red beads'][v], setup,
      `What is the minimum number of ${things} you need to take to guarantee at least two red ones?`,
      counts(other+2, other+1, other, colors+1),
      `There are ${colors - 1} colors besides red. With ${limit} ${things} of each color, you could take ${colors - 1} × ${limit} = ${other} ${things} before seeing any red ones.\n\nAt that point, only red ${things} would be left in the ${container}. Take two more and you have your pair. You need ${other} + 2 = ${other + 2} ${things} to be sure.`);
  }

  const target = colors;
  const max = limit + (colors-1)*(target-1);
  return item(['Two sets of pencils', 'Sweets in two colors', 'Beads for a bracelet'][v],
    setup + `\n\nYou want two groups of ${target} ${things}. Each group must be a single color, and the groups must be different colors.`,
    `What is the minimum number of ${things} you need to take to guarantee both groups?`,
    counts(max+1, max, 2*target, colors*(target-1)+1),
    `Suppose you take all ${limit} red ${things} first. That gives you one group. You could then take ${target - 1} of each of the ${colors - 1} remaining colors and still fall one short in every other color.\n\nThat gives ${limit} + ${colors - 1} × ${target - 1} = ${max} ${things}. This is the most you can have with only one complete color group, since only one color can reach ${target} and it has at most ${limit} ${things}.\n\nTaking one more means you must now have at least ${target} of a second color. That makes ${max + 1} the smallest number that works every time.`);
}

function cycles(level, v) {
  const [titles, ask] = [
    [['The ferry timetable', 'Departures from the harbor', 'Three ferry routes'],
      'When will ferries next leave on all the routes at the same time?'],
    [['Lights on the hill', 'The flashing beacons', 'Three lights in the dark'],
      'How long will it be until all the beacons flash together again?'],
    [['The practice room', 'Beats in time', 'A trio of drummers'],
      'How long will it be until the drummers all play a beat together again?'],
  ][v];
  const periods = [
    [[3, 6], [5, 10], [4, 12]],
    [[6, 9], [8, 12], [6, 10]],
    [[4, 6, 10], [6, 8, 9], [5, 6, 9]],
  ][level - 1][v];
  const unit = v === 0 ? 'minutes' : 'seconds';
  const start = 578;
  const display = time => v === 0 ? clock(start + time) : time + ' seconds';
  const number = level === 3 ? 'three' : 'two';
  const scene = [
    `At ${clock(start)}, a ferry leaves the harbor on each of ${number} routes. Each route keeps to a regular schedule.`,
    `You can see ${number} beacons on a hill. They have just flashed together. Each beacon flashes at a steady rate.`,
    `There are ${number} drummers in the practice room. They start with a beat together and each keeps a steady rhythm.`,
  ][v];
  const clues = periods.map((p, i) => {
    const position = ['first', 'second', 'third'][i];
    const repeat = [`A ferry leaves on the ${position} route`, `The ${position} beacon flashes`, `The ${position} drummer plays a beat`][v];
    return `${repeat} every ${p} ${unit}.`;
  });

  const max = Math.max(...periods);
  const possible = [max];
  while (periods.some(p => possible.at(-1) % p !== 0)) possible.push(possible.at(-1) + max);
  const common = possible.at(-1);
  const distractors = [max, max*2, max*3, periods[0], periods[0]+periods[1]];
  const choices = [...new Set([common, ...distractors])].slice(0, 4).map(display);
  const explanation = possible.length === 1
    ? `We have to wait at least ${max} ${unit} because that’s the longer of the two intervals. In that time, the shorter interval of ${periods[0]} ${unit} repeats exactly ${max / periods[0] === 2 ? 'twice' : 'three times'}.`
    : `The longest interval is ${max} ${unit}. Start by counting in steps of ${max}. The first times to check are ${list(possible)} ${unit} after the start.\n\nThe first number on that list that is also a multiple of ${periods.length === 2 ? periods[0] : 'both ' + list(periods.slice(0, -1))} is ${common}. You can check that it works for every interval.\n\n` +
      periods.map(p => `• ${common} ÷ ${p} = ${common / p}, so the ${p}-${v === 0 ? 'minute' : 'second'} interval repeats ${common / p} times.`).join('\n');
  const answer = [
    `Add ${common} minutes to ${clock(start)}. The ferries will leave together again at ${display(common)}.`,
    `The beacons will flash together again in ${display(common)}.`,
    `The drummers will play the next shared beat in ${display(common)}.`,
  ][v];
  return item(titles[level - 1], logicClues(scene, clues), ask, choices, explanation + '\n\n' + answer);
}

function paths(level, v) {
  const [title, setup, animal, destination] = [
    ['Rooftops', 'A cat is crossing a neighborhood where the rooftops form a square grid. Each jump takes the cat to the next roof.', 'cat', 'a sunny rooftop'],
    ['Orchard', 'An orchard has trees in a square grid. A bee flies from one tree to the next.', 'bee', 'a flowering tree'],
    ['Marsh', 'Lily pads in a pond form a square grid. A frog hops from one pad to the next.', 'frog', 'a large lily pad'],
  ][v];
  const east = v + 2;
  const total = east + (level === 1 ? 1 : 2);
  const destinationRule = `To reach ${destination}, the ${animal} must make exactly ${east} moves east and ${level === 1 ? 'one move' : 'two moves'} north.`;
  const restriction = level === 3 ? ' The first two moves cannot both go east. Otherwise, the moves can happen in any order.' : ' The moves can happen in any order.';
  const prompt = `${setup}\n\n${destinationRule}${restriction} Each different order of moves counts as a separate route.`;
  const ask = `How many different routes can the ${animal} take?`;
  if (level === 1) return item(title, prompt, ask,
    counts(total, total-1, total+1, 2*total),
    `The ${animal} makes ${total} moves in all. Only one goes north, so once you choose when that move happens, every other move must go east.\n\nThe move north could come first, last or anywhere in between. Each of the ${total} possible positions gives a different route. That makes ${total} routes.`);

  const all = total*(total-1)/2;
  const blocked = east*(east-1)/2;
  const answer = level === 2 ? all : all - blocked;
  const choices = [...new Set([answer, total, all-1, all, 2*total, answer+2])].slice(0, 4);
  const reason = `There are ${total} moves in all. Choose two positions for the moves north. Every other move will go east.\n\nThere are ${total} choices for one position and ${total - 1} for the other. Choosing the same two positions in reverse order gives the same route, so divide by two. That gives ${total} × ${total - 1} ÷ 2 = ${all} routes.`;
  const exclude = `Now count the routes that break the rule. If the first two moves go east, only ${east} positions remain for the two moves north. The same counting method gives ${east} × ${east - 1} ÷ 2 = ${blocked} ${blocked === 1 ? 'route' : 'routes'} to exclude.\n\nThat leaves ${all} − ${blocked} = ${answer} allowed routes.`;
  return item((level === 3 ? ['A gap between the roofs', 'A blocked path through the orchard', 'A missing lily pad'] : ['A longer trip across the roofs', 'The bee’s longer route', 'Two hops north'])[v], prompt, ask, counts(...choices),
    level === 3 ? reason + '\n\n' + exclude : reason);
}

function scales(level, v) {
  const [title, setting, large, small] = [
    ['The fruit scale', 'At a market, you compare some fruit on a balance scale.', 'melon', 'plum'],
    ['Pocket change', 'You have a pile of arcade tokens and a pile of coins to compare on a balance scale.', 'token', 'coin'],
    ['Building blocks', 'You put toy blocks on a balance scale to compare their weights.', 'cube', 'brick'],
  ][v];
  const setup = `${setting} The ${large}s all weigh the same, and so do the ${small}s.`;
  const n = 2 + v;
  const weight = 4 + v;
  const big = n * weight;
  const simple = `One ${large} balances ${n} ${small}s.`;
  if (level === 1) return item(title,
    `${setup}\n\n${simple} You put three ${large}s on one side of the scale.`,
    `How many ${small}s do you need on the other side to balance the scale?`,
    counts(3*n, n+3, 2*n, 3*n+1),
    `Each ${large} needs ${n} ${small}s to balance it. With three ${large}s, you need three groups of ${n} ${small}s.\n\nThat makes 3 × ${n} = ${3*n} ${small}s altogether.`);
  const unit = v === 0 ? 'ounces' : 'grams';
  const extra = level === 2 ? 0 : 1;
  const total = big * 2 + weight * (1 + extra);
  const target = level === 2 ? weight : big;
  const clues = [
    extra ? `One ${large} and one ${small} together balance ${n + 1} ${small}s.` : simple,
    `Two ${large}s and ${extra ? 'two ' + small + 's' : 'one ' + small} together weigh ${total} ${unit}.`,
  ];
  const steps = [
    `Each ${large} weighs as much as ${n} ${small}s, so two ${large}s weigh as much as ${2*n} ${small}s. Count the ${extra ? 'two extra ' + small + 's' : 'extra ' + small} as well, and you have the weight of ${total/weight} ${small}s.`,
    `Divide the total weight by ${total/weight}. Each ${small} weighs ${total} ÷ ${total/weight} = ${weight} ${unit}.`,
  ];
  if (extra) {
    steps.unshift(`In the first weighing, take one ${small} off each side. The scale stays level, with one ${large} on one side and ${n} ${small}s on the other.`);
    steps.push(`That means one ${large} weighs ${n} × ${weight} = ${big} ${unit}.`);
  }
  return item((extra ? ['Weighing the melon', 'The weight of a token', 'The weight of a cube'] : ['The weight of a plum', 'Weighing a coin', 'The weight of a brick'])[v],
    logicClues(setup, clues), `How many ${unit} does one ${extra ? large : small} weigh?`,
    counts(target, extra ? weight : big, target+1, total), steps.join('\n\n'));
}

export const logic = bank('logic', [
  ranking, categories, transfer, rotation, teams, turns, guarantee, cycles, paths, scales,
]);
