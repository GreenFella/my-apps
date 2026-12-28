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

function alibi(level, v, people) {
  const [site, crime] = [
    ['the pier', 'A compass vanished'], ['the studio', 'A violin was switched'],
    ['the bakery', 'A recipe was copied'],
  ][v];
  const start = [538, 650, 465][v] + 11 * (level - 1);
  const trip = [7, 12, 9][v];
  const job = level === 1 ? 0 : 4 + v;
  const lag = level === 3 ? 5 + v : 0;
  const needed = trip * 2 + job;
  const arrivals = [0, -2, -5, -1].map(d => clock(start + needed + lag + d));
  const log = cycle(people.map((p, j) => p + ' ' + arrivals[j]), v + 1).join(', ');
  if (!job) {
    const times = people.map((p, j) => p + ' ' + clock(start + [0, 2, 1, 4][j]));
    return item(['Last boat', 'Recording booth', 'The oven timer'][v],
      crime + ' at ' + site + ' at ' + clock(start + trip) + '. The suspects walked from the inn, at least ' + trip +
      ' minutes away. Departure log: ' + cycle(times, v + 1).join(', ') + '.',
      'Who could have arrived in time?', people,
      'Subtract ' + trip + ' minutes from ' + clock(start + trip) + '. The latest possible departure is ' +
      clock(start) + ', exactly when ' + people[0] + ' left. Everyone else left too late.');
  }
  const extra = lag ? ' The return clock runs ' + lag + ' minutes fast.' : '';
  return item(['The missing compass', 'A quiet switch', 'The secret recipe'][v] + ' · ' + clock(start),
    crime + ' at ' + site + '. Four suspects walked from the inn at ' + clock(start) + '. The shortest walk takes ' + trip + ' minutes each way.' +
    ' The job takes ' + job + ' minutes. Inn returns: ' + log + '.' + extra,
    'Who had enough time?', people,
    'Allow ' + trip + ' minutes twice plus ' + job + ' for the job. Earliest return is ' + clock(start + needed) + '.' +
    (lag ? ' The fast clock would show ' + arrivals[0] + '.' : '') +
    ' Only ' + people[0] + ' has the required ' + needed + ' minutes.');
}

function layers(level, v) {
  if (level === 3) return [
    item('Under the pier', 'Four boats docked one at a time. A rope from Gull lies over Kite’s rope but under Swift’s. Tern arrived before Swift but after Gull. Each new rope lies on top.',
      'Which boat arrived third?', ['Tern', 'Gull', 'Kite', 'Swift'],
      'The ropes order three arrivals as Kite, Gull, Swift. Tern must fit between Gull and Swift, making it third.'),
    item('A patch of blue', 'A signed painting has varnish over the signature. The signature crosses a blue repair. The original paint lies beneath all three layers. Each layer was added once. A catalog claims the repair came after signing.',
      'Which claim can you disprove?', ['The repair followed signing', 'The painting was signed after repair', 'Varnish was applied last'],
      'The blue repair lies under the signature, which lies beneath the varnish. The catalog reverses the repair and signing.'),
    item('Mailbag mix-up', 'A label covers a stamp. A blue pen line crosses the stamp but disappears under the label. Red ink crosses onto the stamp without touching the blue line or the label.',
      'Which happened first with certainty?', ['The stamp was applied', 'The blue line was drawn', 'The red mark was made', 'The label was attached'],
      'Both colors came after the stamp, and the label went over the blue line. The red mark’s exact position remains open, but the stamp predates everything.'),
  ][v];
  const [site, marks] = [
    ['The wet pier', ['a boot print', 'a cart rut', 'a paw print', 'a bike track']],
    ['The gallery floor', ['red paint', 'chalk dust', 'blue ink', 'green wax']],
    ['The old poster', ['a sticker', 'a stamp', 'a signature', 'a price tag']],
  ][v];
  const [a, b, c, d] = cycle(marks, level - 1);
  const clues = [b + ' covers ' + a, c + ' covers ' + b, d + ' covers ' + c];
  const order = [a, b, c, d].slice(0, level + 2);
  const ask = ['Which mark came first?', 'Which mark came second?'][level - 1];
  return item(site + ' · ' + ['First trace', 'Between layers'][level - 1],
    'Each mark was made once. New marks cover old ones. The examiner reports ' + list(cycle(clues.slice(0, level + 1), 1)) + '.',
    ask, options(order[level - 1], order),
    'Read from the bottom layer up. The order is ' + order.join(' → ') + '.');
}

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function forgery(level, v) {
  const [place, record] = [['Zoo', 'feeding slip'], ['Lighthouse', 'inspection log'], ['Theater', 'rehearsal pass']][v];
  const anchor = (level + 2 * v) % 7;
  const gap = (level + 1) * 7 + v + 2;
  const first = level === 1 ? 1 : 4 + v;
  const sign = level === 2 ? -1 : 1;
  const day = first + gap;
  const date = d => d <= 30 ? 'April ' + d : 'May ' + (d - 30);
  const source = date(sign > 0 ? first : day);
  const target = date(sign > 0 ? day : first);
  const answer = (anchor + sign * gap % 7 + 7) % 7;
  return item(place + ' · ' + target,
    'A forged ' + record + ' lists ' + target + ' as a ' + days[(answer + 1) % 7] +
    '. A genuine log shows ' + source + ' was a ' + days[anchor] + ' that year.' + (day > 30 ? ' April has 30 days.' : ''),
    'Which weekday belongs on the ' + target + ' entry?',
    [0, 1, -1, 2].map(n => days[(answer + n + 7) % 7]),
    'The dates are ' + gap + ' days apart. Remove whole weeks to leave ' + (gap % 7) +
    ' days. Count ' + (sign < 0 ? 'back' : 'forward') + ' from ' + days[anchor] + ' to ' + days[answer] + '.');
}

function testimony(level, v) {
  const cases = [
    [
      item('The bell rope', 'A bell was rung once while the gate was locked. Only the caretaker and the gardener were inside. A film shows the caretaker on the roof throughout. The only bell rope is in the cellar.',
        'Who pulled the rope?', ['The gardener', 'The caretaker', 'Someone outside'],
        'The locked gate limits the suspects to two. The caretaker could not be on the roof and in the cellar at once, leaving the gardener.'),
      item('The wrong uniform', 'A witness saw a courier wearing a blue coat and carrying a striped bag. Ivy wore red and carried stripes. Ren wore blue with a plain bag. Mo wore blue with stripes.',
        'Whose outfit matches?', ['Mo', 'Ivy', 'Ren'],
        'The coat rules out Ivy. The bag rules out Ren. Only Mo matches both details.'),
      item('The torn ticket', 'A torn ticket ends in 7. Its matching stub starts with 4. Both pieces carry the same two-digit seat number.',
        'Which seat was booked?', ['47', '74', '44', '77'],
        'The stub gives the first digit, 4. The ticket gives the last digit, 7. Read in that order, the number is 47.'),
    ],
    [
      item('The blue scarf', 'One person took the scarf. Tess says “Leo did it.” Leo says “Tess is wrong.” Ari says “It was Tess.” Exactly two statements are true.',
        'Who took the scarf?', ['Tess', 'Ari', 'Leo'],
        'Tess and Leo directly contradict each other. One of those two accounts is true, so Ari must supply the second truth. Ari names Tess.'),
      item('Borrowed thunder', 'The show used one thunder effect. The technician says it was recorded. The director says it was live. The actor says it was live. Exactly one account is true.',
        'What happened?', ['Recorded thunder', 'Live thunder', 'The clues leave both possible'],
        'If it were live, two people would be right. Only recorded thunder leaves exactly one true account, the technician’s.'),
      item('Rain at the glasshouse', 'Every visitor used one entrance. The east door left wet prints after noon, the west door always left chalk. A visitor came after noon and left neither. The only other entrance was a hatch.',
        'Which entrance did the visitor use?', ['The hatch', 'The east door', 'The west door'],
        'No chalk rules out the west door. After noon the east door would have left wet tracks, so the hatch is the only remaining entrance.'),
    ],
    [
      item('A missing reel', 'Exactly one of three projectionists took the reel. In this group the thief always lies and everyone else tells the truth. Mia says “Noor took it.” Noor says “Pax took it.” Pax says “Noor is lying.”',
        'Which projectionist took it?', ['Noor', 'Mia', 'Pax'],
        'Noor and Pax contradict each other, so the liar is among them. Mia is honest and names Noor. That makes Noor’s accusation false and Pax’s statement true.'),
      item('A kite in the attic', 'A kite is in the loft, shed or van. Three clues read “It is not in the loft,” “It is in the van” and “It is not in the shed.” Exactly one is true.',
        'Where is the kite?', ['The clues leave two places possible', 'Only the van', 'Only the shed', 'Only the loft'],
        'The van makes all three claims true. In the loft only the last claim holds. In the shed only the first holds. Both the loft and the shed fit.'),
      item('The swapped portraits', 'All three labels, Ada, Ben and Chen, are on the wrong portraits. The portrait labeled Ben shows a person wearing glasses. Only Ada wore glasses.',
        'Whose portrait is labeled Ada?', ['Chen', 'Ben', 'Ada'],
        'Ben’s label is on Ada’s portrait. The remaining portraits are Ben and Chen. Chen’s own label cannot go on Chen, so it goes on Ben. Ada’s label must be on Chen.'),
    ],
  ];
  return cases[level - 1][v];
}

function exchange(level, v, people) {
  const [a, b, c, d] = people;
  const [token, title] = [['brass key', 'Vault'], ['ticket', 'Backstage'], ['wax seal', 'Embassy']][v];
  const swaps = [
    [[a, b], [b, c]],
    [[a, b], [c, d], [b, d]],
    [[c, d], [b, c], [a, b], [a, d]],
  ][level - 1];
  const reverse = level === 3;
  const known = people[(level + v - 1) % (level === 1 ? 3 : 4)];
  const steps = reverse ? [...swaps].reverse() : swaps;
  const trace = [known];
  for (const pair of steps) {
    const holder = trace.at(-1);
    if (pair.includes(holder)) trace.push(pair.find(person => person !== holder));
  }
  const last = trace.at(-1);
  return item(title + ' · ' + ['A quick trade', 'Crossed paths', 'The first owner'][level - 1],
    'Each courier carries a pouch. They trade whole pouches in this order: ' +
    swaps.map(pair => pair.join(' ↔ ')).join(', ') + '. ' + known +
    (reverse ? ' ends' : ' starts') + ' with the ' + token + '.',
    reverse ? 'Who started with it?' : 'Who ends up with it?',
    options(last, people.slice(0, level === 1 ? 3 : 4)),
    'Follow the pouch ' + (reverse ? 'backward from the last trade' : 'forward from the first trade') +
    '. Ignore trades that leave it alone. Its path is ' + trace.join(' → ') + '.');
}

function shipment(level, v) {
  const [object, title] = [['coins', 'The mint'], ['tiles', 'Palace mosaic'], ['beads', 'Market stall']][v];
  const real = [10, 50, 8][v];
  const delta = [2, 5, 3][v];
  const n = 6 + v * 2 + level;
  const count = v + level;
  const total = n * real - count * delta;
  const packaging = 12 + v;
  const mark = total + packaging;
  const honest = n * real;
  const scale = level === 3 ? 4 + v : 0;
  const weighed = level === 1 ? total : mark + scale;
  return item(title + ' · ' + ['Underweight', 'Sealed parcel', 'Faulty scale'][level - 1],
    n + ' ' + object + ' should weigh ' + real + ' g each, but some are fake.' +
    ' Each fake weighs ' + (real - delta) + ' g. ' +
    (level > 1 ? 'Including a ' + packaging + ' g box, the' : 'The') + ' display reads ' + weighed + ' g.' +
    (scale ? ' The scale reads ' + scale + ' g too high.' : ''),
    'How many fakes are there?', counts(count, count + 1, count - 1, count + 2),
    (scale ? 'Subtract the ' + scale + ' g error. ' : '') +
    (level > 1 ? 'Remove the box weight to get ' + total + ' g. ' : '') +
    'The real set would weigh ' + honest + ' g. The shortfall is ' + (honest - total) +
    ' g. Each fake accounts for ' + delta + ' g, giving ' + count + ' fakes.');
}

function evidence(level, v, people) {
  const [a, b, c, d] = people;
  const [place, event, clues] = [
    ['Museum', 'replaced the gem', ['knew the code', 'held a pass', 'reported for duty']],
    ['Race day', 'altered the scores', ['entered the tent', 'had a radio', 'signed in']],
    ['Harbor', 'moved the buoy', ['rented a boat', 'had tools', 'went offshore']],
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
      return 'Everyone except ' + sole + ' ' + clues[i];
    }
    return 'Only ' + list(cycle(group, v % group.length)) + ' ' + clues[i];
  });
  const pool = people.slice(0, level === 1 ? 3 : 4);
  const survivors = pool.filter(p => sets[0].includes(p) && sets[1].includes(p));
  return item(place + ' · ' + ['Two lists', 'Cross-check', 'Exceptions'][level - 1],
    'Whoever ' + event + ' met every condition below. The records are complete.\n' + report.join('. ') + '.',
    'Which suspect fits?', options(target, pool),
    'The first two records together leave ' + listOne(survivors) + '. ' +
    (level === 1 ? 'Each other suspect misses one requirement.' : 'Of those, only ' + target + ' also ' + clues[2] + '.'));
}

function listOne(values) {
  return values.length === 1 ? values[0] : list(values);
}

function missing(level, v) {
  const [thing, title] = [['tickets', 'Ghost seats'], ['receipts', 'Till audit'], ['labels', 'Lost luggage']][v];
  const first = 81 + v * 37 + level * 4;
  const n = 25 + v + level * 7;
  const last = first + n - 1;
  const stolen = 4 + v + level;
  const excluded = level === 1 ? 0 : 3 + v;
  const torn = level === 3 ? 2 + v : 0;
  const present = n - stolen - excluded - torn;
  return item(title + ' · Batch ' + first,
    'A roll had ' + thing + ' numbered ' + first + ' through ' + last + '. ' +
    (excluded ? 'Numbers ' + (first + 10) + ' through ' + (first + 9 + excluded) + ' were officially voided and removed. ' : '') +
    (torn ? 'Another ' + torn + ' were destroyed. ' : '') +
    'Only ' + present + ' remain. All other missing ' + thing + ' were stolen.',
    'How many were stolen?', counts(stolen, stolen - 1, stolen + 1, stolen + (excluded || 2)),
    'Count both endpoints. The roll started with ' + n + '. Subtract ' + present + ' still on hand' +
    (excluded ? ', ' + excluded + ' voided' : '') + (torn ? ' and ' + torn + ' destroyed' : '') +
    '. That leaves ' + stolen + ' unaccounted for.');
}

function routes(level, v) {
  if (level === 1) return [
    item('The locked drawbridge', 'A messenger crossed the moat without getting wet. The bridge was raised and the only boat was gone. Of the castle’s three routes, that leaves one dry passage.',
      'Which route was used?', ['The tunnel', 'The bridge', 'The boat'],
      'A raised bridge blocks a crossing and no boat was available. The tunnel is the remaining dry passage.'),
    item('Room service', 'A tray went from floor 3 up two floors, then down one. The hotel records say it stayed on that last floor.',
      'Where should you search?', ['Floor 4', 'Floor 2', 'Floor 5'],
      'Two floors up from 3 gives 5. Go back down one to finish on 4.'),
    item('The express stop', 'A traveler left Oak station at noon, heading east without changing trains. The noon local goes west. Only the express and the local left Oak at noon.',
      'Which train carried the traveler?', ['The express', 'The local', 'Either train could fit'],
      'There were only two trains. The local headed the wrong way, leaving the express.'),
  ][v];
  const [site, exit, gates] = [
    ['castle', 'moat', ['Tower', 'Hall', 'Garden']],
    ['hotel', 'street', ['Lobby', 'Bar', 'Garage']],
    ['station', 'platform', ['Cafe', 'Kiosk', 'Tunnel']],
  ][v];
  const n = v + 3 * level;
  const mins = [4 + n, 6 + n, 8 + n];
  const last = level === 1 ? [0,0,0] : [7,2,1];
  const delay = level === 3 ? [0,2,0] : [0,0,0];
  const target = (level - 1 + v) % 3;
  const times = mins.map((m, i) => m + last[i] + delay[i]);
  const clues = gates.map((g, i) => g + ' ' + mins[i] + (level > 1 ? ' + ' + last[i] : ''));
  return item(['Castle escape', 'Hotel escape', 'Station escape'][v] + ' · ' + times[target] + ' minutes',
    'A thief crossed the ' + site + ' to the ' + exit + ' in exactly ' + times[target] + ' minutes. ' +
    'Fixed route times in minutes' + (level > 1 ? ' before + after each checkpoint' : '') + ': ' +
    cycle(clues, 1).join(', ') + '.' + (level === 3 ? ' A mandatory 2-minute search at ' + gates[1] + ' was extra.' : '') +
    ' No other stops.',
    'Which route fits?', options(gates[target], gates),
    (level === 3 ? 'Add the search at ' + gates[1] + '. ' : 'Compare full journey times. ') +
    gates.map((g, i) => g + ' takes ' + times[i]).join(', ') + ' minutes. Only ' + gates[target] + ' matches.');
}

function serial(level, v) {
  const items = ['Locker', 'Cabin', 'Studio'];
  const first = 3 + (level + 2*v) % 5;
  const code = (a, b, c) => String(100 * a + 10 * b + c);
  const middle = first - 2;
  const total = [9, 8, 7][v];
  const last = total - middle;
  const answer = code(first, middle, last);
  const decoys = [code(first, middle + 1, last - 1), code(first - 1, middle, last), code(first, middle, last + 1)];
  const start = level === 1 ? 'It begins with ' + first : 'Its digits add up to ' + (first + total);
  const end = level === 3 ? 'Its last two digits total ' + total : 'It ends in ' + last;
  return item(items[v] + ' · ' + ['Torn note', 'Lost digit', 'Two sums'][level - 1],
    'The missing bag is behind a numbered door. Three scraps describe its number. ' + start + '. ' +
    end + '. The middle digit is two less than the first.',
    'Which door hides the bag?', [answer, ...decoys],
    level === 1 ? 'The middle digit is ' + first + ' minus 2, or ' + middle + '. Put it between ' + first + ' and ' + last + '.' :
    level === 2 ? 'The first two digits total ' + (first + middle) + '. They differ by two, giving ' + first + ' and ' + middle + ' in that order. Append ' + last + '.' :
    'Subtract ' + total + ' from the full sum for a first digit of ' + first + '. Take away 2 to get ' + middle + ' in the middle. The final digit is ' + total + ' minus ' + middle + ', or ' + last + '.');
}

export const detective = bank('detective', [
  alibi, layers, forgery, testimony, exchange, shipment, evidence, missing, routes, serial,
]);

function ranking(level, v, people) {
  const [a,b,c,d] = people;
  const [title, relation, order] = [
    ['The tallest climber', 'is taller than', ['Tallest', 'Second tallest', 'Third tallest', 'Shortest']],
    ['Piano recital', 'plays before', ['First', 'Second', 'Third', 'Last']],
    ['Race to the jetty', 'finishes ahead of', ['First', 'Second', 'Third', 'Last']],
  ][v];
  const pair = (x, y) => x + ' ' + relation + ' ' + y;
  const last = v ? 'last' : 'shortest';
  const first = v ? 'first' : 'tallest';
  const clues = [
    [pair(a,b), pair(b,c)],
    [pair(a,c), pair(c,d), b + ' is immediately after ' + a + ' in the ranking'],
    [b + ' and ' + c + ' are consecutive in that order', pair(a,b), d + ' is neither ' + first + ' nor between ' + a + ' and ' + b],
  ][level - 1];
  const pool = level === 1 ? [a,b,c] : people;
  const rank = (v + level) % pool.length;
  const label = rank === pool.length - 1 ? last : order[rank].toLowerCase();
  return item(title + ' · ' + ['Two clues', 'One place apart', 'The final order'][level - 1],
    'Rank ' + list(cycle(pool, 1)) + (v ? ' from first to last' : ' from tallest to shortest') + ' with no ties. ' +
    cycle(clues, v % clues.length).join('. ') + '.',
    'Who is ' + label + '?', options(pool[rank], pool),
    ['Combine the two comparisons.', 'Place ' + a + ' ahead of ' + c + ' and ' + d + ', then tuck ' + b + ' right behind ' + a + '.',
      'Keep ' + b + ' and ' + c + ' together after ' + a + '. The only space left for ' + d + ' is at the end.'][level - 1] +
    ' The order is ' + pool.join(' → ') + '.');
}

function categories(level, v) {
  if (v === 1) return [
    item('The lighthouse rule', 'Whenever the fog horn sounds, the warning lamp flashes. The warning lamp has stayed dark all day.',
      'What can you conclude?', ['The horn never sounded today', 'The lamp is broken', 'There was thick fog today'],
      'A horn blast would have required a flash. There was no flash, so there was no blast. The rule says nothing about the weather or why the lamp stayed dark.'),
    item('Two shifts', 'Every guard works the day shift, the night shift or both. Eight work days and six work nights. There are eleven guards in all.',
      'How many work both shifts?', ['3', '2', '5', '6'],
      'The two lists have fourteen entries for eleven people. Each person working both shifts adds exactly one extra entry. The difference is three.'),
    item('Lunar archive', 'All sealed files are blue. Some blue files are maps. No maps are public. Every file outside the public collection has a number.',
      'Which is guaranteed?', ['Some numbered files are blue', 'Some maps are sealed', 'Every blue file has a number', 'Every numbered file is sealed'],
      'Choose one of the blue maps. It cannot be public, so it has a number. Nothing requires that map to be sealed or other blue files to be numbered.'),
  ][level - 1];
  if (v === 2) return [
    item('Which tray?', 'Only red trays can go into the oven. Noa sees a blue tray, a yellow tray and a red tray. One was just removed from the oven. The rules were followed.',
      'Which tray came out?', ['The red tray', 'The yellow tray', 'The blue tray'],
      'The rule excludes every nonred tray. The single red tray is the only possible one.'),
    item('The night crew', 'Every pilot carries a badge. Only crew members carry badges. Some crew members are cooks.',
      'Which conclusion follows?', ['Every pilot is a crew member', 'Every cook carries a badge', 'Some pilots are cooks'],
      'Follow the chain from pilot to badge holder to crew member. Nothing says that the cooks overlap with the pilots or badge holders.'),
    item('The last bus', 'If the train is delayed, Lila takes the bus. If she takes the bus, she buys a ticket or uses her pass. She bought no ticket and left her pass at home.',
      'Which claim must be false?', ['The train was delayed', 'Lila rode the train', 'Lila stayed home'],
      'Both bus payment options are ruled out, so Lila never took the bus. A delay would force a bus trip, ruling out that delay too. Her actual trip remains unknown.'),
  ][level - 1];
  const [title, x, y, z] = ['Cloud forest', 'blue flowers', 'shade plants', 'rare plants'];
  const part = 'In this garden, all ' + x + ' are ' + y + '. ';
  const none = 'No ' + y + ' are ' + z + '.';
  const some = 'Some ' + x + ' are ' + z + '.';
  const ask = 'What must follow from the rules?';
  if (level === 1) return item(title + ' · The rule', part + none, ask,
    ['No ' + x + ' are ' + z, 'All ' + y + ' are ' + x, 'All ' + z + ' are ' + y],
    'The entire group of ' + x + ' sits inside the group of ' + y + '. That larger group excludes all ' + z + '.');
  if (level === 2) return item(title + ' · The overlap', part + some, ask,
    ['Some ' + z + ' are ' + y, 'All ' + z + ' are ' + x, 'All ' + y + ' are ' + z],
    'Pick an example shared by ' + x + ' and ' + z + '. It also belongs to ' + y +
    '. One shared example proves overlap, but tells us nothing about the remaining members.');
  return item(title + ' · The exception',
    'In this garden, some ' + x + ' are ' + y + '. ' + none + ' Some ' + z + ' are ' + x + '.', ask,
    ['At least two distinct ' + x + ' exist', 'Every one of the ' + x + ' belongs to both groups',
      'There are more ' + z + ' than ' + y],
    'One of the ' + x + ' belongs to ' + y + ', another to ' + z +
    '. Those groups cannot overlap, so the two examples must be different. No group sizes are given.');
}

function transfer(level, v, [a,b]) {
  const [unit, title] = [['shells', 'Shore swap'], ['stickers', 'Sticker album'], ['marbles', 'Playground trade']][v];
  const moved = 2 + level + 2 * v;
  const base = 5 + 3 * v;
  const total = 2 * (base + moved);
  const start = base + 2 * moved;
  const exchange = a + ' gives ' + moved + ' to ' + b;
  if (level === 1) return item(title + ' · The gap',
    a + ' has ' + start + ' ' + unit + ' and ' + b + ' has ' + base + '. ' + a + ' gives one to ' + b + '.',
    'How much larger is ' + a + '’s pile now?', counts(2*moved-2, 2*moved, 2*moved-1, 2*moved+1),
    'The original gap is ' + (2*moved) + '. One pile shrinks by one and the other grows by one, closing the gap by two.');
  if (level === 2) return item(title + ' · Fair shares',
    a + ' and ' + b + ' have ' + total + ' ' + unit + ' altogether. ' + exchange + ', leaving both with equal piles.',
    'How many did ' + a + ' start with?', counts(start, base, total/2, start+1),
    'Split ' + total + ' into two equal shares of ' + total/2 + '. Undo the gift by adding ' + moved + ' back to ' + a + '’s pile.');
  const end = base + moved;
  return item(title + ' · Double or nothing',
    a + ' and ' + b + ' share ' + 3*end + ' ' + unit + '. After ' + exchange + ', ' + b + ' has twice as many as ' + a + '.',
    'How many did ' + b + ' have before the gift?', counts(2*end-moved, 2*end, 2*end+moved, end),
    'The final piles split into three equal shares of ' + end + '. ' + b + ' ends with two shares, or ' + 2*end + '. Subtract ' + moved + ' to reverse the gift.');
}

function rotation(level, v, people) {
  const [a,b,c,d] = people;
  const [title, place] = [['The last slice', 'a pizza'], ['Game night', 'a game board'], ['Tea for four', 'a teapot']][v];
  const clues = [a + ' faces ' + c, b + ' is one seat clockwise from ' + a];
  const original = [a,b,c,d];
  const final = level === 1 ? original : level === 2 ? [d,b,c,a] : [d,c,b,a];
  const changes = level === 1 ? '' : ' Then ' + a + ' swaps with ' + d + '.' +
    (level === 3 ? ' The two who stayed put now swap with one another.' : '');
  const index = (v + 1) % 4;
  const offset = [1, 2, 3][v];
  const relation = ['immediately clockwise from', 'opposite', 'immediately counterclockwise from'][v];
  const target = final[(index + offset) % 4];
  return item(title + ' · ' + ['Four seats', 'Trading seats', 'Musical chairs'][level - 1],
    list(cycle(people, 1)) + ' sit around ' + place + ', equally spaced. ' + clues.join('. ') + '.' + changes,
    'Who ends up ' + relation + ' ' + final[index] + '?', options(target, people),
    'Start clockwise with ' + original.join(' → ') + '. ' +
    (level > 1 ? 'The swaps give ' + final.join(' → ') + '. ' : '') +
    'Count ' + offset + ' clockwise from ' + final[index] + ' to reach ' + target + '.');
}

function teams(level, v, [a,b,c,d]) {
  const [title, job] = [['Pottery class', 'share a kiln'], ['Canoe camp', 'paddle together'], ['Dance rehearsal', 'perform a duet']][v];
  const candidates = [a,b,c,d];
  const pair = (x, y) => x + ' and ' + y;
  const yes = pair(a,b);
  const simple = [a + ' must join', c + ' cannot join ' + a, d + ' is away'];
  const extra = [a + ' can only join with ' + b, c + ' can only join with ' + d, d + ' is away'];
  const hard = [a + ' can only join with ' + b, 'exactly one of ' + a + ' and ' + c + ' must join',
    c + ' can only join with ' + a];
  return item(title + ' · ' + ['First picks', 'Absent partner', 'The ultimatum'][level - 1],
    'Exactly two of ' + list(cycle(candidates, 2)) + ' will ' + job + '. Rules: ' +
    cycle([simple, extra, hard][level - 1], v).join(', ') + '.',
    'Which pair must be chosen?', [yes, pair(a,c), pair(b,d), pair(c,d)],
    ['Start with ' + a + '. Rule out ' + c + ' as a partner and remove absent ' + d + '.',
      'Without ' + d + ', ' + c + ' cannot join. The remaining two satisfy the partnership rule.',
      'Choosing ' + c + ' would force ' + a + ', violating the exactly-one rule. So ' + a + ' joins, bringing ' + b + '.'][level - 1] +
    ' The pair is ' + yes + '.');
}

const compass = ['north', 'east', 'south', 'west'];
function turns(level, v) {
  const [title, object] = [['The brass arrow', 'A weather vane'], ['Factory reset', 'A robot'], ['Hidden garden', 'A sprinkler']][v];
  const start = v + 1;
  const rotations = [[1, 1], [-1, 2], [2, 1]][v];
  if (level === 2) rotations.push(v === 0 ? -1 : 1, v === 2 ? 2 : 1);
  if (level === 3) rotations.unshift(-1, 2, v === 0 ? 2 : 1);
  const path = [start];
  for (const turn of rotations) path.push((path.at(-1) + turn + 4) % 4);
  const moves = rotations.map(r => r === 2 ? 'half turn' : r === 1 ? 'quarter right' : 'quarter left');
  const reverse = level === 3;
  const direction = compass[reverse ? path.at(-1) : start];
  const target = compass[reverse ? start : path.at(-1)];
  return item(title + ' · ' + ['Getting started', 'Full sequence', 'In reverse'][level - 1],
    object + (reverse ? ' ends' : ' starts') + ' facing ' + direction +
    '. The turns in order are ' + list(moves) + '. Right means clockwise.',
    reverse ? 'Which way did it face at first?' : 'Which way does it face at the end?', options(target, compass),
    (reverse ? 'Undo the turns in reverse order, swapping right and left. ' : 'Move one compass point for a quarter turn and two for a half. ') +
    'The directions are ' + (reverse ? path.reverse() : path).map(i => compass[i]).join(' → ') + '.');
}

function guarantee(level, v) {
  const [title, things] = [['Paintbox', 'pencils'], ['Candy jar', 'sweets'], ['Craft drawer', 'beads']][v];
  const types = 3 + v;
  const n = v + 3;
  const limit = n + level;
  const bag = 'A bag has ' + limit + ' ' + things + ' of each of ' + types + ' colors, including red. You draw blindly without replacement.';
  if (level === 1) return item(title + ' · A match', bag,
    'How many draws are needed at minimum to guarantee a matching pair?', counts(types+1, 2, types, types+2),
    'In the worst case each of the first ' + types + ' draws has a different color. One more must match a previous draw.');
  if (level === 2) {
    const other = (types-1)*limit;
    return item(title + ' · Red alert', bag, 'How many draws are needed at minimum to guarantee two reds?',
      counts(other+2, other+1, other, types+1),
      'All ' + other + ' nonred items might appear first. Allow for every one, then two red draws. That takes ' + (other+2) + '.');
  }
  const max = limit + (types-1)*(n-1);
  return item(title + ' · Two sets', bag,
    'How many draws are needed at minimum to guarantee at least ' + n + ' each of two distinct colors?', counts(max+1, max, 2*n, types*(n-1)+1),
    'You could exhaust one color (' + limit + ') and draw ' + (n-1) + ' of each other color, a total of ' + max +
    '. One more forces a second color to reach ' + n + '.');
}

function cycles(level, v) {
  const [title, subject, verb] = [
    ['Ferry timetable', 'ferries', 'leave'], ['Signal hill', 'beacons', 'flash'], ['Practice room', 'drums', 'beat'],
  ][v];
  const periods = [
    [[3,6], [5,10], [4,12]],
    [[6,9], [8,12], [6,10]],
    [[4,6,10], [6,8,9], [5,6,9]],
  ][level-1][v];
  const unit = v === 0 ? 'minutes' : 'seconds';
  const start = v === 0 ? 578 : 0;
  const display = time => v === 0 ? clock(start + time) : time + ' seconds';
  let common = Math.max(...periods);
  const max = common;
  while (periods.some(p => common % p !== 0)) common += max;
  const distractors = [max, max*2, max*3, periods[0], periods[0]+periods[1]].filter(n => n !== common);
  const choices = [...new Set([common, ...distractors])].slice(0, 4).map(display);
  return item(title + ' · ' + ['In step', 'Back in sync', 'Triple match'][level - 1],
    periods.length + ' ' + subject + ' ' + verb + ' together ' + (start ? 'at ' + clock(start) : 'now') +
    '. They repeat every ' + list(periods) + ' ' + unit + ', respectively.',
    'When do they all ' + verb + ' together next?', choices,
    'Find the smallest positive multiple shared by all the intervals. ' +
    common + ' = ' + periods.map(p => p + ' × ' + common/p).join(' = ') + '.' +
    (start ? ' Add ' + common + ' minutes to ' + clock(start) + ' for ' + display(common) + '.' : ' They coincide after ' + common + ' seconds.'));
}

function paths(level, v) {
  const [title, move, unit] = [['Rooftops', 'A cat jumps', 'roof'], ['Orchard', 'A bee flies', 'tree'], ['Marsh', 'A frog hops', 'pad']][v];
  const east = v + 2;
  const north = level === 1 ? 1 : 2;
  const banned = level === 3 ? ' The first two moves cannot both go east.' : '';
  const total = east + north;
  const all = total*(total-1)/2;
  if (level === 1) return item(title + ' · One turn north',
    move + ' one ' + unit + ' at a time on a grid. A trip requires exactly ' + east + ' moves east and one move north, in any order.',
    'How many different routes are there?', counts(total, total-1, total+1, 2*total),
    'The single northward move can be first, last, or anywhere in between. Each of the ' + total + ' positions gives one route.');
  const blocked = east*(east-1)/2;
  const answer = level === 2 ? all : all - blocked;
  const choices = [...new Set([answer, total, all-1, all, 2*total, answer+2])].slice(0, 4);
  return item(title + ' · ' + (banned ? 'Blocked shortcut' : 'Two moves north'),
    move + ' one ' + unit + ' at a time on a grid. A trip takes exactly ' + east + ' moves east and two moves north in some order.' + banned,
    'How many different routes are allowed?', counts(...choices),
    'Choose the two northward positions out of ' + total + ' moves. That gives ' + total + ' × ' + (total-1) + ' ÷ 2 = ' + all +
    ' routes.' + (banned ? ' With two east moves fixed first, ' + east + ' positions remain. Exclude the ' + blocked +
    ' ways to choose two of those, leaving ' + answer + '.' : ' Divide by two because the northward moves are identical.'));
}

function scales(level, v) {
  const [title, large, small] = [['The fruit scale', 'melon', 'plum'], ['Pocket change', 'token', 'coin'], ['Building blocks', 'cube', 'brick']][v];
  const n = 2 + v;
  const weight = 4 + v;
  const big = n * weight;
  if (level === 1) return item(title + ' · Even trade',
    'One ' + large + ' balances ' + n + ' ' + small + 's. All items of each kind weigh the same.',
    'How many ' + small + 's balance three ' + large + 's?', counts(3*n, n+3, 2*n, 3*n+1),
    'Replace each ' + large + ' with ' + n + ' ' + small + 's. Three such groups weigh the same as ' + 3*n + ' ' + small + 's.');
  const unit = v === 0 ? 'ounces' : 'grams';
  const extra = level === 2 ? 0 : 1;
  const total = big * 2 + weight * (1 + extra);
  const target = level === 2 ? weight : big;
  return item(title + ' · ' + (extra ? 'Cancel a pair' : 'Hidden weight'),
    'Identical items weigh the same. One ' + large + (extra ? ' plus one ' + small : '') + ' balances ' +
    (n + extra) + ' ' + small + 's. Two ' + large + 's and ' + (extra ? 'two ' + small + 's' : 'one ' + small) +
    ' weigh ' + total + ' ' + unit + '.',
    'What does one ' + (extra ? large : small) + ' weigh in ' + unit + '?', counts(target, extra ? weight : big, target+1, total),
    (extra ? 'Remove one ' + small + ' from both sides of the balance. ' : '') +
    'Each ' + large + ' equals ' + n + ' ' + small + 's, so the total equals ' + (total/weight) + ' ' + small + 's. Divide ' + total +
    ' by ' + (total/weight) + ' to get ' + weight + ' per ' + small + '.' + (extra ? ' Multiply by ' + n + ' to get ' + big + ' per ' + large + '.' : ''));
}

export const logic = bank('logic', [
  ranking, categories, transfer, rotation, teams, turns, guarantee, cycles, paths, scales,
]);
