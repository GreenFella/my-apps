// Stable slots. Each block of 30 contains ten concepts, revisited twice
// with new data. The gym shuffles the choices, so the solution goes first.
export const probability = [];
export const statistics = [];

function series(bank, first, examples, make) {
  examples.forEach((args, variant) => {
    const number = first + variant * 10;
    const name = bank === probability ? 'probability' : 'statistics';
    bank[number - 1] = {
      id: name + '-' + String(number).padStart(3, '0'),
      level: Math.ceil(number / 30),
      ...make(...args),
    };
  });
}

function card(title, prompt, ask, choices, why, chart) {
  return { title, prompt, ask, choices: choices.map(String), why, ...(chart && { chart }) };
}

function fraction(a, b) {
  const gcd = (x, y) => y ? gcd(y, x % y) : x;
  const g = gcd(a, b);
  return b === g ? String(a / g) : `${a / g}/${b / g}`;
}

const pct = n => Number(n.toFixed(3)) + '%';
const money = n => '$' + n.toFixed(2);

// Probability · single events and sample spaces

series(probability, 1, [['red marbles', 3, 7], ['brass tokens', 4, 12], ['gold stars', 6, 15]], (item, k, n) =>
  card('Lucky dip', `A pouch contains ${k} ${item} and ${n} other prizes. Each prize is equally likely to be drawn.`,
    `What is the chance of drawing one of the ${item}?`,
    [fraction(k, n + k), fraction(k, n), fraction(n, n + k)],
    `Count everything in the pouch. There are ${k} winning draws out of ${k + n} possible draws.`));

series(probability, 2, [['a delayed train', 15], ['a cloudy day', 65], ['a sold-out show', 40]], (event, p) =>
  card('The other side', `A forecast puts the chance of ${event} at ${p}%.`,
    'What chance does it give the opposite outcome?', [pct(100 - p), pct(p), pct(p / 2)],
    `The event and its opposite cover every possibility exactly once. Subtract ${p}% from 100%.`));

series(probability, 3, [[6, 4], [8, 6], [12, 4]], (n, k) =>
  card('On the edge', `A fair ${n}-sided die is numbered from 1 to ${n}. You win on any roll of at least ${k}.`,
    'What is your chance of winning?',
    [fraction(n - k + 1, n), fraction(n - k, n), fraction(k, n)],
    `Include ${k} itself. The winning faces run from ${k} through ${n}, giving ${n - k + 1} chances in ${n}.`));

series(probability, 4, [['blue', 90, 6], ['red', 120, 5], ['yellow', 180, 7]], (color, angle, n) =>
  card('Uneven slices', `A spinner has ${n} sectors of different sizes. Just one is ${color}, covering ${angle}°. The pointer stops at a uniformly random angle.`,
    `How likely is ${color}?`, [fraction(angle, 360), fraction(1, n), fraction(1, n - 1)],
    `Each degree has the same chance. The ${color} sector covers ${angle} of 360 degrees, regardless of the number of sectors.`));

series(probability, 5, [[5, 'heads'], [8, 'tails'], [12, 'heads']], (n, side) =>
  card('Due for a change?', `A fair coin lands ${side} ${n} times in a row. Each toss is independent.`,
    'How likely is the streak to continue for one more toss?',
    ['1/2', fraction(1, 2 ** (n + 1)), fraction(n, n + 1)],
    `The first ${n} tosses are history. Only one new toss is uncertain, so either face still has a 1 in 2 chance.`));

series(probability, 6, [['melodies', 2, 5], ['stickers', 3, 4], ['postcards', 3, 7]], (things, a, b) =>
  card('Two picks', `Two friends each pick one of ${b} different ${things} independently and uniformly. ${a} of the ${b} have a seaside theme.`,
    'What is the chance both pick a seaside theme?',
    [fraction(a * a, b * b), fraction(a, b), fraction(a * (a - 1), b * (b - 1))],
    `Each friend has the same ${a}/${b} chance. Multiply the two probabilities. They can even pick the same one.`));

series(probability, 7, [['vanilla', 'mango', 4, 3, 12], ['cherry', 'lime', 2, 5, 18], ['apple', 'lemon', 5, 6, 20]], (a, b, x, y, n) =>
  card('Two favorite flavors', `A jar has ${n} single-flavor sweets, including ${x} ${a} and ${y} ${b}. You take one at random.`,
    `What is the chance of ${a} or ${b}?`,
    [fraction(x + y, n), fraction(x, n), fraction(n - x - y, n)],
    `No sweet has both flavors, so add the two counts. There are ${x + y} favorites among ${n} sweets.`));

series(probability, 8, [['runners', 7, 2], ['singers', 10, 3], ['chefs', 12, 5]], (people, n, k) =>
  card('Call sheet', `A random draw puts ${n} ${people} in order. Jules is one of them.`,
    `How likely is Jules to be among the first ${k}?`,
    [fraction(k, n), fraction(1, n), fraction(1, k)],
    `Jules is equally likely to land in any one of ${n} slots. Exactly ${k} of those slots qualify.`));

series(probability, 9, [['sunny', 9, 30], ['windy', 8, 20], ['foggy', 6, 24]], (weather, count, days) =>
  card('Weather diary', `You marked ${count} of ${days} days as ${weather}. You choose a page uniformly at random, one page per day.`,
    `What is the probability, as a percentage, of a ${weather} day?`,
    [pct(100 * count / days), pct(count), pct(100 - 100 * count / days)],
    `Divide ${count} marked pages by ${days} total pages and multiply by 100. This describes the diary, not tomorrow’s forecast.`));

series(probability, 10, [[15, 3], [20, 5], [30, 6]], (n, k) =>
  card('Ticket check', `Tickets are numbered 1 through ${n}. One is chosen uniformly at random. You win if its number is a multiple of ${k}.`,
    'What is the probability of winning?',
    [fraction(1, k), fraction(k, n), fraction(n / k - 1, n)],
    `Every group of ${k} consecutive numbers contains one winner. There are ${n / k} such groups, including the last ticket.`));

// Probability · combining events

series(probability, 31, [['ripe pears', 4, 10], ['concert passes', 5, 8], ['rare comics', 3, 9]], (item, k, n) =>
  card('Without replacement', `A blind draw offers ${n} prizes, including ${k} ${item}. Two prizes are drawn uniformly without replacement.`,
    `What is the chance both are ${item}?`,
    [fraction(k * (k - 1), n * (n - 1)), fraction(k * k, n * n), fraction(k - 1, n - 1)],
    `The first draw has chance ${k}/${n}. After one success only ${k - 1} targets and ${n - 1} prizes remain. Multiply ${k}/${n} by ${k - 1}/${n - 1}.`));

series(probability, 32, [['late bus', 10], ['missed penalty', 20], ['faulty bulb', 30]], (event, p) =>
  card('At least one', `The chance of a ${event} is ${p}% per trial. You observe two independent trials.`,
    `What is the chance of at least one ${event}?`,
    [pct(100 - (100 - p) ** 2 / 100), pct(2 * p), pct(p * p / 100)],
    `The chance of neither is ${100 - p}% × ${100 - p}% = ${pct((100 - p) ** 2 / 100)}. Take the complement. Simply adding would count two hits twice.`));

series(probability, 33, [['keys', 30, 60], ['passes', 70, 40], ['codes', 20, 50]], (item, a, b) =>
  card('Just one works', `Two ${item} work independently. The first has a ${a}% chance of working, the second a ${b}% chance.`,
    'How likely is exactly one to work?',
    [pct(a + b - 2 * a * b / 100), pct(a * b / 100), pct(a + b - a * b / 100)],
    `First alone gives ${pct(a * (100 - b) / 100)}. Second alone gives ${pct(b * (100 - a) / 100)}. These cases cannot coincide, so add them.`));

series(probability, 34, [['a treasure hunt', 5], ['a maze game', 8], ['a bonus round', 10]], (game, sum) => {
  const pairs = 6 - Math.abs(7 - sum);
  return card('A target total', `In ${game}, roll two independent fair six-sided dice numbered 1 to 6.`,
    `What is the chance the total is ${sum}?`,
    [fraction(pairs, 36), '1/11', fraction(Math.ceil(pairs / 2), 36)],
    `The first die can show ${Math.max(1, sum - 6)} through ${Math.min(6, sum - 1)}. Each has one matching second roll. That’s ${pairs} ordered pairs out of 36.`);
});

series(probability, 35, [['cyclists', 24, 10, 40], ['skaters', 18, 6, 50], ['runners', 36, 15, 60]], (group, k, m, n) =>
  card('A narrower pool', `Of ${n} club members, ${k} are ${group}. Of those ${k}, exactly ${m} train at dawn. A member is chosen at random and turns out to be one of the ${group}.`,
    'What is the chance this member trains at dawn?',
    [fraction(m, k), fraction(m, n), fraction(k, n)],
    `The new information narrows the pool to ${k} people. Count the ${m} early risers within that group.`));

series(probability, 36, [['tea', 'coffee', 40, 50, 20], ['jazz', 'rock', 55, 25, 10], ['art', 'math', 35, 60, 15]], (a, b, x, y, z) =>
  card('Shared fans', `In a class, ${x}% like ${a}, ${y}% like ${b} and ${z}% like both. Pick one student uniformly at random.`,
    'How likely are they to like at least one of the two?',
    [pct(x + y - z), pct(x + y), pct(x + y - 2 * z)],
    `Adding gives ${x + y}%, counting fans of both twice. Subtract the shared ${z} percentage points once.`));

series(probability, 37, [['ring toss', 3, 12, 6], ['lucky wheel', 4, 15, 5], ['duck pond', 5, 24, 8]], (game, cost, prize, n) =>
  card('The fairground', `A ${game} game costs $${cost} per play and pays $${prize} with probability 1/${n}, otherwise nothing. You pay even when you win.`,
    'What is the expected net result per play?',
    [`Lose $${cost - prize / n}`, `Gain $${prize / n}`, `Lose $${cost}`],
    `Average payout is $${prize} ÷ ${n} = $${prize / n}. Subtract the $${cost} fee, which applies to every play.`));

series(probability, 38, [[5, 'speakers'], [7, 'dancers'], [8, 'musicians']], (n, group) =>
  card('Back to back', `A festival puts ${n} solo ${group} in a uniformly random running order. Two friends both appear.`,
    'What is the chance the friends perform consecutively?',
    [fraction(2, n), fraction(1, n), fraction(2, n - 1)],
    `There are ${n} × ${n - 1} ÷ 2 = ${n * (n - 1) / 2} equally likely pairs of slots. Exactly ${n - 1} pairs are neighbors, one for each gap.`));

series(probability, 39, [['path', 5], ['tunnel', 4], ['gate', 6]], (way, n) =>
  card('Meeting point', `Two explorers each choose a ${way} independently and uniformly from the same ${n} options.`,
    'What is the chance they choose the same one?',
    [fraction(1, n), fraction(1, n * n), fraction(n - 1, n)],
    `The first explorer may choose anything. Exactly one of the second explorer’s ${n} options matches. Picking a specific pair in advance would be harder.`));

series(probability, 40, [[3, 'tails'], [4, 'heads'], [5, 'tails']], (n, side) =>
  card('One odd toss', `You toss a fair coin ${n} times independently.`,
    `How likely is it that ${side} appears exactly once?`,
    [fraction(n, 2 ** n), fraction(1, 2 ** n), fraction(2 ** n - 1, 2 ** n)],
    `There are ${2 ** n} equally likely sequences. The one occurrence of ${side} can occupy any of ${n} positions. All other tosses must show the opposite side.`));

// Probability · conditional reasoning and counting

series(probability, 61, [['parcels', 20, 90, 10], ['parts', 50, 80, 4], ['bottles', 100, 70, 5]], (goods, bad, hit, falseAlarm) => {
  const wins = bad * hit / 100;
  const mistakes = (1000 - bad) * falseAlarm / 100;
  return card('False alarms', `Of 1,000 ${goods}, ${bad} are damaged. A scanner flags ${hit}% of damaged items and ${falseAlarm}% of intact items. Pick one flagged item at random.`,
    'How likely is it to be damaged?',
    [fraction(wins, wins + mistakes), pct(hit), pct(bad / 10)],
    `There are ${wins} true alerts and ${mistakes} false alerts. Only ${wins} of ${wins + mistakes} flagged items are damaged. A high detection rate alone can be misleading.`);
});

series(probability, 62, [['beads', 4, 6], ['socks', 3, 5], ['ribbons', 5, 7]], (item, r, b) => {
  const n = r + b;
  return card('Mixed pair', `A box holds ${r} red and ${b} blue ${item}. You take two at random without replacement.`,
    'How likely are the colors to differ?',
    [fraction(2 * r * b, n * (n - 1)), fraction(r * b, n * (n - 1)), fraction(2 * r * b, n * n)],
    `Red then blue has chance ${r}/${n} × ${b}/${n - 1}. Blue then red gives the same product. Add both orders.`);
});

series(probability, 63, [['doors', 5], ['platforms', 8], ['costumes', 10]], (item, n) =>
  card('An accidental match', `Three actors independently pick from the same ${n} ${item}. Each option is equally likely, and sharing is allowed.`,
    'What is the chance at least two pick the same option?',
    [fraction(3 * n - 2, n * n), fraction(3, n), fraction(1, n * n)],
    `The first pick is free. To avoid a match the second has ${n - 1} choices, then the third has ${n - 2}. Subtract ${n - 1}/${n} × ${n - 2}/${n} from 1.`));

series(probability, 64, [[4], [6], [8]], n =>
  card('A glimpse of the dice', `Two independent fair ${n}-sided dice numbered 1 to ${n} roll behind a screen. A display lights up exactly when at least one shows 1. It lights up.`,
    'How likely is a double 1?',
    [fraction(1, 2 * n - 1), fraction(1, n), fraction(1, n * n)],
    `There are ${n} pairs with the first die showing 1 and ${n} with the second. Double 1 appears in both lists. Count it once among ${2 * n - 1} possible pairs.`));

series(probability, 65, [['cards', 6, 9, 1, 4], ['chips', 8, 10, 3, 5], ['tiles', 5, 6, 2, 8]], (items, a, n, b, m) =>
  card('Which box?', `Box A has ${a} gold ${items} among ${n}. Box B has ${b} among ${m}. Choose a box by fair coin, then draw one item uniformly. It’s gold.`,
    'What is the chance you picked box A?',
    [fraction(a * m, a * m + b * n), fraction(a, a + b), fraction(a, n)],
    `Both boxes start equally likely. Their gold rates are ${a}/${n} and ${b}/${m}. Divide A’s rate by the sum of both to get ${fraction(a * m, a * m + b * n)}.`));

series(probability, 66, [[3], [4], [6]], n =>
  card('Switch or stay?', `A prize is equally likely to be behind any of ${n} doors. Pick one. A host who knows the answer always opens ${n - 2} empty, unchosen ${n === 3 ? 'door' : 'doors'}, leaving your door and one other closed.`,
    'If you always switch, how often do you win?',
    [fraction(n - 1, n), '1/2', fraction(1, n)],
    `Switching wins exactly when the original pick was wrong. The host must keep the prize closed, so the switch wins in ${n - 1} of ${n} initial cases.`));

series(probability, 67, [['a seed sprouts', 40], ['a shot scores', 60], ['an alarm sounds', 30]], (event, p) => {
  const oneOrder = p * p * (100 - p) / 10000;
  return card('Two out of three', `In each of three independent trials, ${event} with probability ${p}%.`,
    'How likely are exactly two successes?',
    [pct(3 * oneOrder), pct(oneOrder), pct(p * p / 100)],
    `Two successes followed by a failure have probability ${pct(oneOrder)}. The failure could come first, second or last. Multiply by 3.`);
});

series(probability, 68, [['puzzles', 6, 2], ['parcels', 8, 3], ['tickets', 10, 4]], (items, n, k) =>
  card('At least one star', `Exactly ${k} of ${n} ${items} are marked with stars. Choose two different items at random.`,
    'How likely are you to find at least one star?',
    [fraction(n * (n - 1) - (n - k) * (n - k - 1), n * (n - 1)), fraction(2 * k, n), fraction(k, n)],
    `Missing twice means picking from ${n - k} plain items, then ${n - k - 1}. Subtract ${n - k}/${n} × ${n - k - 1}/${n - 1} from 1. The second draw has one fewer choice.`));

series(probability, 69, [['tennis', 60], ['chess', 40], ['darts', 70]], (game, p) => {
  const sweep = p * p / 100;
  const decider = 2 * sweep * (100 - p) / 100;
  return card('First to two', `In a ${game} match you win each game independently with probability ${p}%. Games cannot end in a draw. First to two wins takes the match.`,
    'What is your chance of winning the match?',
    [pct(sweep + decider), pct(sweep), pct(p)],
    `Win both opening games (${pct(sweep)}), or split the first two in either order and win the third (${pct(decider)}). Add these disjoint paths.`);
});

series(probability, 70, [['lamps', 10, 30], ['pumps', 20, 25], ['sensors', 40, 10]], (goods, a, b) =>
  card('Hidden dependence', `Each of two ${goods} could fail this week. Their failure chances are ${a}% and ${b}%. You know nothing about whether their failures are linked.`,
    'What is the largest possible chance both fail?',
    [pct(Math.min(a, b)), pct(a * b / 100), pct(a + b)],
    `Both failing requires the rarer failure, so ${Math.min(a, b)}% is the ceiling. It’s attainable if every rarer failure coincides with the other. Multiplying assumes independence.`));

// Statistics · reading a claim
const bars = (base, unit, ...values) => ({ base, unit, bars: values });

series(statistics, 1, [['book sales', 80, 90, 100], ['orders', 90, 95, 100], ['visits', 60, 80, 100]], (data, base, a, b) =>
  card('Twice as big', `A slide on ${data} claims “We doubled our numbers!” The second bar looks twice the size of the first.`,
    'What explains the appearance?',
    [`The axis starts at ${base}, exaggerating the difference`, `The second value is twice ${a}`, 'The two bars use different units'],
    `The bars show ${a - base} and ${b - base} units above the baseline. Doubling ${a} would require ${2 * a}. Read the labels before comparing lengths.`,
    bars(base, '', ['May', a], ['June', b])));

series(statistics, 2, [['approval', 40, 50], ['turnout', 60, 72], ['retention', 25, 40]], (what, a, b) =>
  card('Points or percent?', `A headline says ${what} rose from ${a}% to ${b}%. The writer wants to report the change in percentage points.`,
    'What number belongs in the headline?',
    [b - a, 100 * (b - a) / a, b],
    `Subtract the percentages directly. ${b} − ${a} = ${b - a} percentage points. Dividing by ${a} instead gives relative growth.`,
    bars(0, '%', ['Before', a], ['After', b])));

series(statistics, 3, [['tips', 4, 5, 6, 7, 48], ['fares', 8, 9, 10, 13, 60], ['bids', 7, 10, 12, 15, 81]], (what, a, b, c, d, e) =>
  card('The middle receipt', `A local paper quotes a high average. Five ${what} were $${a}, $${b}, $${c}, $${d} and $${e}.`,
    'What is the median amount?',
    [money(c), money((a + b + c + d + e) / 5), money((a + e) / 2)],
    `The amounts are sorted. Two are below $${c} and two above. The large final value pulls up the mean but leaves the middle unchanged.`));

series(statistics, 4, [['fans of a local writer', 'that writer’s newsletter', 94], ['people who enjoy running', 'a marathon club', 89], ['locals who like jazz', 'a jazz festival', 85]], (group, source, p) =>
  card('Asking the fans', `In a survey about hobbies, ${p}% of respondents were ${group}. The city recruited only through ${source}.`,
    'What is the safest interpretation?',
    [`${p}% of respondents fit that description`, `${p}% of the city fits that description`, `At least ${p}% of all residents fit it`],
    `The recruitment channel attracts people who already like the subject. A percentage for these respondents cannot establish the citywide rate.`));

series(statistics, 5, [['returns', 7, 100, 12, 300], ['faults', 6, 200, 20, 500], ['complaints', 9, 100, 27, 300]], (what, a, n, b, m) =>
  card('Bigger store, bigger count', `East records ${a} ${what} from ${n} orders. West has ${b} from ${m} orders. Management highlights West’s larger total.`,
    `Which location has more ${what} per 100 orders?`,
    a * m === b * n ? ['They are tied', 'East', 'West'] : a * m > b * n ? ['East', 'West', 'They are tied'] : ['West', 'East', 'They are tied'],
    `Divide by order count. East has ${100 * a / n} per 100 and West has ${100 * b / m}. Raw totals hide the different sales volumes.`));

series(statistics, 6, [['ice cream sales', 'sunburns', 'hot weather'], ['hot drink sales', 'heater use', 'cold weather'], ['hotel bookings', 'museum visits', 'tourist season']], (a, b, cause) =>
  card('Moving together', `A town finds that ${a} rise in the same weeks as ${b}. A reporter claims the first trend causes the second.`,
    'What should a careful editor say?',
    [`Both could rise because of ${cause}`, 'Matching trends prove the first causes the second', 'The second trend must cause the first'],
    `A common influence like ${cause} could drive both. The weekly records alone cannot identify a direction of cause.`));

series(statistics, 7, [['minutes', 8, 12, 22], ['points', 10, 20, 60], ['pages', 14, 16, 45]], (unit, a, b, c) =>
  card('One huge value', `A report lists three results in ${unit}. A headline uses the largest value as the average.`,
    'What is the arithmetic mean?',
    [(a + b + c) / 3, b, c],
    `Give each result equal weight. Add ${a}, ${b} and ${c}, then divide the sum of ${a + b + c} by three.`,
    bars(0, '', ['Ava', a], ['Ben', b], ['Cleo', c])));

series(statistics, 8, [['red', 'blue', 'gold', 42, 35], ['train', 'bus', 'bike', 46, 29], ['tea', 'juice', 'milk', 39, 33]], (a, b, c, x, y) =>
  card('Winner by a mile?', `Voters each choose one ${a === 'red' ? 'color' : a === 'tea' ? 'drink' : 'way to travel'}. The headline says “A majority picked ${a}.”`,
    'Which description fits the result?',
    ['The top choice fell short of a majority', 'More than half picked the top choice', 'The leaders tied for first'],
    `${x}% is the largest share, but a majority requires more than 50%. Together the alternatives received ${100 - x}%.`,
    bars(0, '%', [a, x], [b, y], [c, 100 - x - y])));

series(statistics, 9, [['delays', 20, 12], ['breakdowns', 30, 24], ['cancellations', 80, 60]], (what, a, b) =>
  card('A falling count', `At the same service volume, ${what} fell from ${a} last month to ${b} this month.`,
    'What was the percentage decrease?',
    [pct(100 * (a - b) / a), pct(a - b), pct(100 * b / a)],
    `Start with last month’s ${a}. The drop of ${a - b} divided by ${a} gives ${pct(100 * (a - b) / a)}. The remaining fraction answers a different question.`));

series(statistics, 10, [['train station', 20, 8], ['concert hall', 40, 10], ['bike rack', 16, 2]], (place, total, empty) =>
  card('Counting vacancies', `A sign at a ${place} reports ${empty} open spaces among ${total} usable ones. The manager wants to advertise the occupied share.`,
    'What percentage is occupied?',
    [pct(100 * (total - empty) / total), pct(100 * empty / total), pct(total - empty)],
    `${total} − ${empty} = ${total - empty} spaces in use. Divide this count by all ${total} usable spaces to get the occupancy rate.`));

// Statistics · checking denominators, samples and scales

series(statistics, 31, [['schools', 30, 90, 70, 50], ['teams', 20, 60, 80, 85], ['classes', 40, 75, 60, 95]], (group, n, x, m, y) =>
  card('Pooling pass rates', `Two ${group} share an exam. The first enters ${n} students and ${x}% pass. The other enters ${m} students and ${y}% pass.`,
    'What percentage of all students passed?',
    [pct((n * x + m * y) / (n + m)), pct((x + y) / 2), pct((n * y + m * x) / (n + m))],
    `Count students first. ${n * x / 100} pass in one group and ${m * y / 100} in the other, out of ${n + m} total. A simple average would give each group equal weight.`));

series(statistics, 32, [['a bicycle', 20], ['a subscription', 30], ['a textbook', 10]], (item, p) =>
  card('Back where we started?', `The price of ${item} rises ${p}% and later falls ${p}% from that new price. The seller claims the changes cancel out.`,
    'How does the final price compare with the original?',
    [`${pct(p * p / 100)} lower`, 'Unchanged', `${pct(p * p / 100)} higher`],
    `Start at $100. After the rise it costs $${100 + p}. The cut applies to this higher price, leaving $${100 - p * p / 100}.`));

series(statistics, 33, [['response times', 40, 50, 60], ['queue lengths', 75, 80, 85], ['daily orders', 100, 120, 150]], (what, base, a, b) =>
  card('The cropped scale', `A dashboard compares ${what}. The axis starts above zero, so the bar lengths suggest an especially dramatic change.`,
    'How much higher is the second value, relative to the first?',
    [pct(100 * (b - a) / a), pct(100 * (b - a) / (a - base)), pct(100 * b / a)],
    `Use the labels. Divide the gain of ${b - a} by ${a}. Using only the visible length of ${a - base} in the first bar exaggerates the change.`,
    bars(base, '', ['Old', a], ['New', b])));

series(statistics, 34, [['retail', 120, 80], ['music', 150, 90], ['housing', 200, 150]], (market, old, now) =>
  card('Road to recovery', `A ${market} index fell from ${old} to ${now}. A columnist suggests an equal percentage rise will undo that fall.`,
    'What increase from the new level restores the old one? Round to 1 decimal place.',
    [pct(Number((100 * (old - now) / now).toFixed(1))), pct(Number((100 * (old - now) / old).toFixed(1))), pct(old - now)],
    `The gap is ${old - now}. For a recovery, divide that gap by the smaller current value, ${now}. A percentage fall uses the larger starting value.`));

series(statistics, 35, [['cycling', 'walking', 65, 55], ['tea', 'juice', 75, 60], ['films', 'books', 80, 45]], (a, b, x, y) =>
  card('A survey over 100%', `A poll of 100 people allows multiple choices. ${x} select ${a} and ${y} select ${b}. The editor thinks the results are impossible.`,
    'At least how many people chose both?',
    [x + y - 100, y, 0],
    `There are ${x + y} selections across just 100 people. Even if everyone picked at least one, ${x + y - 100} people must have picked both.`));

series(statistics, 36, [['subscribers', 100, 40, 32], ['voters', 200, 50, 45], ['graduates', 500, 100, 60]], (group, n, r, y) =>
  card('Silent majority', `A poll goes to all ${n} ${group}. Of ${r} replies, ${y} support a proposal. The report counts every nonresponse as opposition.`,
    'What is the highest possible support in the whole group?',
    [pct(100 * (n - r + y) / n), pct(100 * y / r), pct(100 * y / n)],
    `All ${n - r} silent members might support it. Add them to the ${y} known supporters and divide by ${n}. This is an upper bound, not an estimate.`));

series(statistics, 37, [['repairs', 50, 20, 30], ['downloads', 30, 20, 40], ['rentals', 40, 10, 20]], (what, old, first, second) =>
  card('A selective start', `A press release highlights a jump in ${what} since February. It leaves out January’s figures.`,
    'Which claim about the full period is true?',
    [`March finished ${Math.abs(second - old)} ${second > old ? 'above' : 'below'} January`, `March finished ${second - first} above January`, 'March matched January'],
    `The February-to-March rise was ${second - first}. Over the full period compare March’s ${second} directly with January’s ${old}.`,
    bars(0, '', ['Jan', old], ['Feb', first], ['Mar', second])));

series(statistics, 38, [['recipes', 12, 3], ['workouts', 18, 6], ['lessons', 15, 5]], (item, n, m) =>
  card('Only the finishers', `A course offers ${n} ${item}. Only ${m} of 30 starters finished. A reviewer surveyed just the finishers, who all loved it, and reported universal satisfaction.`,
    'Which concern directly challenges that conclusion?',
    ['People who left may have disliked the course', 'All who left definitely disliked the course', 'The completion rate proves the lessons were easy'],
    `Only ${m} of 30 starters were asked. The ${30 - m} missing experiences could change the conclusion, especially if unhappy participants were more likely to leave.`));

series(statistics, 39, [['cafés', 2], ['towns', 3], ['venues', 4]], (group, factor) =>
  card('The giant icon', `A graphic compares sales at two ${group}. The second sells ${factor} times as much. The artist scales both the width and height of a square by ${factor}.`,
    'How many times as large is the second square’s area?',
    [`${factor * factor} times`, `${factor} times`, `${factor + 1} times`],
    `Area is width times height. The visual footprint grows by ${factor} × ${factor} = ${factor * factor}, overstating the sales ratio.`));

series(statistics, 40, [['boxes', 100, 80, 4], ['bags', 200, 125, 6], ['packs', 400, 200, 10]], (name, a, b, price) =>
  card('Same price sticker', `A shop sells smaller ${name} for the same $${price} each. Contents fall from ${a} g to ${b} g.`,
    'What happens to the price per gram?',
    [`It rises ${pct(100 * (a - b) / b)}`, `It rises ${pct(100 * (a - b) / a)}`, 'It stays the same'],
    `Divide the new unit price ($${price} ÷ ${b}) by the old one ($${price} ÷ ${a}). The price cancels, giving a ratio of ${a}/${b}. Each gram now costs ${pct(100 * (a - b) / b)} more.`));

// Statistics · selection effects, aggregation and inference

series(statistics, 61, [['orders', 90, 80, 60, 50], ['repairs', 95, 85, 70, 60], ['cases', 80, 75, 40, 35]], (items, x, y, a, b) => {
  const east = (20 * x + 80 * a) / 100;
  const west = (80 * y + 20 * b) / 100;
  return card('The ranking flips', `Two teams handle 100 ${items} each. East finishes ${x}% of 20 easy jobs and ${a}% of 80 hard ones. West finishes ${y}% of 80 easy jobs and ${b}% of 20 hard ones.`,
    'Which statement is supported by the totals?',
    [`West finishes ${west - east} more jobs overall`, `East finishes ${x - y} more jobs overall`, 'Both finish equally many jobs'],
    `East finishes ${east} jobs, West ${west}. East leads within each category, but West gets more easy jobs. This reversal is called Simpson’s paradox.`);
});

series(statistics, 62, [['wages', 8, 5], ['savings', 6, 4], ['revenue', 12, 5]], (what, rise, inflation) =>
  card('After inflation', `Over a year ${what} rose ${rise}% while the cost of the same basket of goods rose ${inflation}%.`,
    'How much did purchasing power rise, to two decimal places?',
    [pct(Number((100 * (rise - inflation) / (100 + inflation)).toFixed(2))), pct(rise - inflation), pct(rise)],
    `Compare growth factors. Divide ${1 + rise / 100} by ${1 + inflation / 100}, subtract 1 and convert to a percentage. Subtracting the two rates is only an approximation.`));

series(statistics, 63, [['cycling', 30, 60], ['driving', 40, 60], ['rowing', 6, 12]], (mode, a, b) =>
  card('The round trip', `On a ${mode} trip, two legs cover equal distances without stopping. The first averages ${a} km/h, the second ${b} km/h. A tracker averages the two speeds equally.`,
    'What is the actual average speed in km/h?',
    [2 * a * b / (a + b), (a + b) / 2, a],
    `Use 1 km per leg. The total time is 1/${a} + 1/${b} hours. Divide 2 km by that time to get ${2 * a * b / (a + b)} km/h. The slower leg lasts longer.`));

series(statistics, 64, [['products', 6, 75, 100], ['articles', 8, 50, 85], ['speeches', 5, 72, 80]], (items, n, avg, best) =>
  card('Leaving out the best', `A panel gave ${n} ${items} a mean score of ${avg}. Its highest score, ${best}, was dropped for the published summary.`,
    'What mean appeared in the summary?',
    [(n * avg - best) / (n - 1), avg, Number(((n * avg - best) / n).toFixed(2))],
    `The total was ${n} × ${avg} = ${n * avg}. Remove ${best} points and one observation. Divide the remaining ${n * avg - best} by ${n - 1}.`));

series(statistics, 65, [['cafés', 2, 8], ['kiosks', 4, 10], ['stores', 5, 20]], (group, n, m) =>
  card('Averages of averages', `A chain grew from ${n} to ${m} ${group}. Mean sales per outlet rose from $100 to $120. A headline credits every original outlet with 20% growth.`,
    'Which change is guaranteed?',
    [`Total sales rose by $${120 * m - 100 * n}`, 'Every original outlet gained exactly $20', 'The median sales figure rose 20%'],
    `Multiply each mean by the number of outlets. Sales rose from $${100 * n} to $${120 * m}. The means reveal neither individual changes nor the medians.`));

series(statistics, 66, [['workshops', 80, 60, 10], ['clubs', 70, 50, 40], ['courses', 90, 60, 20]], (group, a, b, share) =>
  card('A tilted sample', `In a poll about ${group}, ${a}% of juniors and ${b}% of seniors approve. The poll samples equal numbers of each. In the population, ${share}% are juniors and everyone else is a senior.`,
    'Using the poll’s rates, what is the population-weighted estimate?',
    [pct(b + share * (a - b) / 100), pct((a + b) / 2), pct(a - share * (a - b) / 100)],
    `For every 100 people, weight the junior rate by ${share}/100 and the senior rate by ${100 - share}/100. The unweighted poll overrepresents juniors.`));

series(statistics, 67, [['headlines', 5], ['layouts', 10], ['slogans', 20]], (item, n) =>
  card('Hunting for a hit', `A marketer tests ${n} ${item} independently. None truly work better. Each test has a 5% chance of falsely declaring an improvement. Only successes get reported.`,
    'How likely is at least one false hit? Round to the nearest percent.',
    [pct(Math.round(100 * (1 - 0.95 ** n))), pct(5 * n), '5%'],
    `The chance of no false hit is 0.95 raised to the power ${n}, about ${pct(Math.round(100 * 0.95 ** n))}. Subtract from 100%. More attempts make a lucky headline more likely.`));

series(statistics, 68, [['crashes', 8, 2], ['leaks', 12, 3], ['errors', 15, 3]], (type, x, y) =>
  card('A striking reduction', `A safety trial reports ${x} ${type} per 1,000 uses without a safeguard and ${y} per 1,000 with it. An ad highlights the relative reduction.`,
    'At these rates, how many fewer incidents per 10,000 uses?',
    [(x - y) * 10, 100 * (x - y) / x, x - y],
    `The absolute difference is ${x - y} per 1,000. Scale it up tenfold for 10,000 uses. The relative reduction of ${pct(100 * (x - y) / x)} describes a different quantity.`,
    bars(0, '', ['Without', x], ['With', y])));

series(statistics, 69, [['buses', 2, 10], ['elevators', 3, 9], ['trams', 4, 12]], (what, a, b) =>
  card('The waiting paradox', `Gaps between ${what} alternate between ${a} and ${b} minutes. You arrive at a uniformly random time in a repeating cycle. A timetable quotes the simple mean gap.`,
    'How likely are you to land in the longer gap?',
    [fraction(b, a + b), '1/2', fraction(a, a + b)],
    `Every cycle lasts ${a + b} minutes. The long interval takes ${b} of those minutes. Sampling a time gives longer intervals more weight than counting arrivals does.`));

series(statistics, 70, [['test scores', 40, 80], ['ratings', 30, 60], ['lap times', 20, 90]], (what, a, b) =>
  card('Can we pool medians?', `Two groups each report three ${what}. Their medians are ${a} and ${b}. An analyst gives ${(a + b) / 2} as the combined median, using the mean of the middle pair for six values.`,
    'What can you conclude?',
    ['That median is possible but not guaranteed', 'Equal group sizes guarantee that median', 'That median is impossible'],
    `Three copies of each median give ${(a + b) / 2}. But groups [${a}, ${a}, ${b}] and [${b}, ${b}, ${b}] keep both group medians while the combined median becomes ${b}.`));
