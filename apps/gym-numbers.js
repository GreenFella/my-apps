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

series(probability, 1, [
  ['The marble bag', 'red marble', 3, 7],
  ['Brass tokens', 'brass token', 4, 12],
  ['A gold star', 'gold star', 6, 15],
], (title, item, k, n) =>
  card(title, `At a fair, you get to pull one prize from a bag without looking. The bag holds ${k} ${item}s and ${n} other prizes. Each prize has an equal chance of being picked.`,
    `What’s the chance you’ll pull out a ${item}?`,
    [fraction(k, n + k), fraction(k, n), fraction(n, n + k)],
    `Start by counting all the prizes in the bag. There are ${k} + ${n} = ${k + n} prizes altogether.\n\nOf those, ${k} are ${item}s. Your chance of picking one is ${k} out of ${k + n}, or ${fraction(k, k + n)}.`));

series(probability, 2, [
  ['The morning train', 'The railway estimates a 15% chance that your train will be delayed.', 'the train will leave without a delay', 15],
  ['Cloud cover', 'The forecast gives a 65% chance of cloud cover at noon tomorrow.', 'the sky will be clear at noon', 65],
  ['Tickets for tonight', 'The theater estimates a 40% chance that tonight’s show will sell out.', 'there will be at least one ticket left when the show starts', 40],
], (title, prompt, other, p) =>
  card(title, prompt, `What’s the chance that ${other}?`, [pct(100 - p), pct(p), pct(p / 2)],
    `There are only two possible outcomes, and one of them must happen. Their chances must add up to 100%.\n\nThat leaves 100% − ${p}% = ${100 - p}% for the chance that ${other}.`));

series(probability, 3, [[6, 4], [8, 6], [12, 4]], (n, k) =>
  card(`The ${n}-sided die`, `In a board game, you roll a die with ${n} sides numbered 1 through ${n}. Every side is equally likely to land face up. You win the round if you roll a ${k} or higher.`,
    'What’s your chance of winning the round on this roll?',
    [fraction(n - k + 1, n), fraction(n - k, n), fraction(k, n)],
    `A roll of ${k} counts as a win too. Counting from ${k} through ${n} gives you ${n - k + 1} winning numbers out of ${n} possible rolls. That makes your chance of winning ${fraction(n - k + 1, n)}.`));

series(probability, 4, [['blue', 90, 6], ['red', 120, 5], ['yellow', 180, 7]], (color, angle, n) =>
  card(`The ${color} slice`, `A prize wheel is divided into ${n} slices of different sizes. Only one slice is ${color}, and it takes up ${angle}° of the circle.\n\nWhen you spin the wheel, the pointer is equally likely to stop at any angle.`,
    `What’s the chance the pointer lands on the ${color} slice?`, [fraction(angle, 360), fraction(1, n), fraction(1, n - 1)],
    `The bigger a slice is, the more places the pointer can land in it. Counting the slices would give each one the same chance.\n\nA full circle is 360°. The ${color} slice takes up ${angle}° of it, so your chance is ${angle}/360, or ${fraction(angle, 360)}.`));

series(probability, 5, [[5, 'heads'], [8, 'tails'], [12, 'heads']], (n, side) =>
  card(`A streak of ${n}`, `You’ve just tossed a fair coin ${n} times and it landed on ${side} every time. A friend thinks the coin is due to land on the other side. You toss it once more under the same conditions.`,
    `What’s the chance of getting ${side} again?`,
    ['1/2', fraction(1, 2 ** (n + 1)), fraction(n, n + 1)],
    `You already know how the first ${n} tosses turned out. Those results have no effect on the next toss.\n\nA fair coin still has two equally likely outcomes, so the chance of ${side} on this toss is 1/2.`));

series(probability, 6, [['melodies', 2, 5], ['stickers', 3, 4], ['postcards', 3, 7]], (things, a, b) =>
  card(`Seaside ${things}`, `Two friends each use an app to pick one of ${b} ${things} at random. Of the ${b} options, ${a} have a seaside theme.\n\nThe app gives each option the same chance every time. The friends can even get the same one.`,
    'What’s the chance that both friends get something with a seaside theme?',
    [fraction(a * a, b * b), fraction(a, b), fraction(a * (a - 1), b * (b - 1))],
    `Each friend has a ${a} in ${b} chance of getting a seaside theme. The first pick leaves all ${b} choices available for the second friend.\n\nFor both friends to get a seaside theme, multiply the two chances together. That gives ${a}/${b} × ${a}/${b} = ${fraction(a * a, b * b)}.`));

series(probability, 7, [['vanilla', 'mango', 4, 3, 12], ['cherry', 'lime', 2, 5, 18], ['apple', 'lemon', 5, 6, 20]], (a, b, x, y, n) =>
  card(`A jar of ${n} sweets`, `Your favorite flavors are ${a} and ${b}. There are ${n} sweets in a jar, each with just one flavor. The jar contains ${x} ${a} sweets and ${y} ${b} sweets. You pick one sweet at random.`,
    'What’s the chance you get one of your two favorite flavors?',
    [fraction(x + y, n), fraction(x, n), fraction(n - x - y, n)],
    `Each sweet has only one flavor, so you can add the two counts without counting anything twice.\n\nYou’d be happy with ${x} + ${y} = ${x + y} of the ${n} sweets. That gives you a chance of ${fraction(x + y, n)}.`));

series(probability, 8, [
  ['On the starting line', 'runners in a relay', 7, 2],
  ['The singing competition', 'singers in a contest', 10, 3],
  ['The cooking show', 'chefs in a cooking competition', 12, 5],
], (title, group, n, k) =>
  card(title, `Jules is one of ${n} ${group}. The organizer draws all ${n} names from a hat, one at a time, to decide who goes first, second and so on.`,
    `What’s the chance that Jules is among the first ${k} people chosen?`,
    [fraction(k, n), fraction(1, n), fraction(1, k)],
    `Jules is equally likely to be in any of the ${n} positions. The first ${k} of those positions count, so the chance is ${fraction(k, n)}.`));

series(probability, 9, [['sunny', 9, 30], ['windy', 8, 20], ['foggy', 6, 24]], (weather, count, days) =>
  card(`A diary of ${weather} days`, `You kept a weather diary for ${days} days, with one page for each day. You marked ${count} of the days as ${weather}. A friend picks a page at random, giving every page the same chance.`,
    `What’s the chance, as a percentage, that your friend picks a page marked “${weather}”?`,
    [pct(100 * count / days), pct(count), pct(100 - 100 * count / days)],
    `Of the ${days} pages your friend could pick, ${count} are marked “${weather}”. Divide ${count} by ${days} and multiply by 100 to get ${pct(100 * count / days)}.\n\nThis percentage describes the days you recorded. Tomorrow’s weather could follow a different pattern.`));

series(probability, 10, [[15, 3], [20, 5], [30, 6]], (n, k) =>
  card(`A draw with ${n} tickets`, `A raffle has one ticket for each number from 1 through ${n}. You draw one ticket at random. You win a prize if the number on it is a multiple of ${k}.`,
    'What’s the chance that your ticket wins?',
    [fraction(1, k), fraction(k, n), fraction(n / k - 1, n)],
    `The winning numbers are ${Array.from({ length: n / k - 1 }, (_, i) => k * (i + 1)).join(', ')} and ${n}.\n\nThat gives you ${n / k} winning tickets out of ${n} tickets altogether. The chance of winning is ${fraction(1, k)}.`));

// Probability · combining events

series(probability, 31, [['ripe pears', 4, 10], ['concert passes', 5, 8], ['rare comics', 3, 9]], (item, k, n) =>
  card(`A chance to win ${item}`, `At a fundraiser, ${n} wrapped prizes are mixed together. Exactly ${k} of the prizes are ${item}. You get to choose two packages at random, one after the other. You keep the first one when you make your second pick.`,
    `What’s the chance that both of your prizes are ${item}?`,
    [fraction(k * (k - 1), n * (n - 1)), fraction(k * k, n * n), fraction(k - 1, n - 1)],
    `On the first pick, ${k} of the ${n} packages have what you want. If you get one of those, only ${k - 1} of the ${n - 1} remaining packages contain the same kind of prize.\n\nTo find the chance of getting both, multiply the chances for the two picks. That gives ${k}/${n} × ${k - 1}/${n - 1} = ${fraction(k * (k - 1), n * (n - 1))}.`));

series(probability, 32, [
  ['The bus connection', 'You need to catch two buses. Each bus has a 10% chance of running late.', 'at least one bus runs late', 'both buses run on time', 10],
  ['Two penalty shots', 'A player takes two penalty shots. She has a 20% chance of missing each shot.', 'she misses at least one shot', 'she scores on both shots', 20],
  ['Two new bulbs', 'You buy two light bulbs. Each has a 30% chance of being faulty.', 'at least one bulb is faulty', 'both bulbs work', 30],
], (title, story, event, opposite, p) =>
  card(title, `${story} The two outcomes are independent, so knowing the first result tells you nothing about the second.`,
    `What’s the chance that ${event}?`,
    [pct(100 - (100 - p) ** 2 / 100), pct(2 * p), pct(p * p / 100)],
    `It’s easier to start with the opposite outcome, where ${opposite}. The chance of that is ${100 - p}% × ${100 - p}% = ${pct((100 - p) ** 2 / 100)}.\n\nSubtract that from 100% and you get ${pct(100 - (100 - p) ** 2 / 100)}. If you simply added ${p}% and ${p}%, you’d count the case where both go wrong twice.`));

series(probability, 33, [['keys', 30, 60], ['passes', 70, 40], ['codes', 20, 50]], (item, a, b) =>
  card(`Two ${item} for one door`, `You have two ${item} for a locked door. The first has a ${a}% chance of opening it. The second has a ${b}% chance. Whether one works has no effect on whether the other works.`,
    `What’s the chance that exactly one of the ${item} opens the door?`,
    [pct(a + b - 2 * a * b / 100), pct(a * b / 100), pct(a + b - a * b / 100)],
    `There are two ways for exactly one to work. The chance that the first works and the second fails is ${a}% × ${100 - b}% = ${pct(a * (100 - b) / 100)}.\n\nThe chance that the first fails and the second works is ${100 - a}% × ${b}% = ${pct(b * (100 - a) / 100)}.\n\nThose outcomes can’t happen together, so add their chances to get ${pct(a + b - 2 * a * b / 100)}.`));

series(probability, 34, [['a treasure hunt', 5], ['a maze game', 8], ['a bonus round', 10]], (game, sum) => {
  const pairs = 6 - Math.abs(7 - sum);
  const rolls = Array.from({ length: pairs }, (_, i) => {
    const first = Math.max(1, sum - 6) + i;
    return `${first} + ${sum - first}`;
  });
  return card(`Rolling a total of ${sum}`, `In ${game}, you roll two fair six-sided dice, one red and one blue. Each die is numbered 1 to 6, and the rolls are independent. You need a total of exactly ${sum} to win.`,
    'What’s the chance you win on this roll?',
    [fraction(pairs, 36), '1/11', fraction(Math.ceil(pairs / 2), 36)],
    `Each of the six results on the red die can go with any of the six results on the blue die. That makes 6 × 6 = 36 equally likely pairs.\n\nWriting the red die first, you can make ${sum} with ${rolls.slice(0, -1).join(', ')} or ${rolls.at(-1)}. That gives you ${pairs} winning pairs out of 36, or ${fraction(pairs, 36)}.`);
});

series(probability, 35, [['cyclists', 24, 10, 40], ['skaters', 18, 6, 50], ['runners', 36, 15, 60]], (group, k, m, n) =>
  card(`The early morning ${group}`, `A sports club has ${n} members, including ${k} ${group}. Exactly ${m} of those ${group} train at dawn.\n\nThe club picks one member at random for an interview. You learn that the person selected is one of the ${group}.`,
    'With that information, what’s the chance the person trains at dawn?',
    [fraction(m, k), fraction(m, n), fraction(k, n)],
    `You can narrow the possible interviewees down to the ${k} ${group}. Everyone else at the club is out of the running.\n\nOf those ${k} people, ${m} train at dawn. That gives a chance of ${fraction(m, k)}.`));

series(probability, 36, [['tea', 'coffee', 40, 50, 20], ['jazz', 'rock', 55, 25, 10], ['art', 'math', 35, 60, 15]], (a, b, x, y, z) =>
  card(`Fans of ${a} and ${b}`, `In a class survey, ${x}% of students say they like ${a} and ${y}% say they like ${b}. The teacher also finds that ${z}% of the class likes both. You choose one student from the class at random.`,
    `What’s the chance the student likes ${a}, ${b} or both?`,
    [pct(x + y - z), pct(x + y), pct(x + y - 2 * z)],
    `Adding ${x}% and ${y}% gives ${x + y}%, but students who like both appear in each group. You’ve counted them twice.\n\nSubtract the overlap once so each student counts just once. That leaves ${x + y}% − ${z}% = ${x + y - z}%.`));

series(probability, 37, [['ring toss', 3, 12, 6], ['prize wheel', 4, 15, 5], ['duck pond', 5, 24, 8]], (game, cost, prize, n) =>
  card(`The ${game} game`, `At the fair, a ${game} game costs $${cost} each time you play. You have a 1 in ${n} chance of winning $${prize}. Otherwise you win nothing. The stall keeps your entry fee either way.`,
    'If you play many times, how much would you expect to gain or lose per game on average?',
    [`Lose $${cost - prize / n}`, `Gain $${prize / n}`, `Lose $${cost}`],
    `Over many games, you’d average one $${prize} prize for every ${n} games. That’s an average payout of $${prize} ÷ ${n} = $${prize / n} per game.\n\nEach game costs $${cost}, so you’d lose $${cost - prize / n} per game on average, even though you can win money on any one try.`));

series(probability, 38, [[5, 'speakers'], [7, 'dancers'], [8, 'musicians']], (n, group) =>
  card(`The festival’s ${group}`, `A festival has ${n} ${group} on its program. They each have a turn on stage, one at a time. Two of them are friends.\n\nThe organizer draws names from a hat to decide the order. Every possible order is equally likely.`,
    'What’s the chance the two friends appear one right after the other, in either order?',
    [fraction(2, n), fraction(1, n), fraction(2, n - 1)],
    `One friend can take any of ${n} places. The other can take any of the ${n - 1} places left. That makes ${n * (n - 1)} equally likely ways to place the two friends.\n\nThere are ${n - 1} neighboring pairs of places, from the first two places to the last two. Either friend can go first, so ${2 * (n - 1)} arrangements work. The chance is ${2 * (n - 1)}/${n * (n - 1)}, or ${fraction(2, n)}.`));

series(probability, 39, [['path', 5], ['tunnel', 4], ['gate', 6]], (way, n) =>
  card(`Choosing a ${way}`, `Two explorers face the same choice of ${n} ${way}s. Each explorer picks one at random without knowing the other’s choice. Every ${way} is equally likely.`,
    `What’s the chance they choose the same ${way}?`,
    [fraction(1, n), fraction(1, n * n), fraction(n - 1, n)],
    `Whatever the first explorer picks, exactly one of the ${n} options will give the second explorer a match. That makes the chance 1/${n}.\n\nIf you named a particular ${way} in advance and needed both explorers to pick it, the chance would be just 1/${n * n}.`));

series(probability, 40, [[3, 'tails'], [4, 'heads'], [5, 'tails']], (n, side) =>
  card(`One in ${n} tosses`, `You toss a fair coin ${n} times and write down the result of each toss. The tosses are independent, so each result is equally likely to be heads or tails.`,
    `What’s the chance you get ${side} exactly once in those ${n} tosses?`,
    [fraction(n, 2 ** n), fraction(1, 2 ** n), fraction(2 ** n - 1, 2 ** n)],
    `Each toss has two possible results. Multiply ${n} copies of 2 together to get ${2 ** n} equally likely sequences.\n\nAny of the ${n} tosses could be the one that comes up ${side}. All the other tosses have to come up ${side === 'heads' ? 'tails' : 'heads'}. That gives ${n} successful sequences out of ${2 ** n}, or ${fraction(n, 2 ** n)}.`));

// Probability · conditional reasoning and counting

series(probability, 61, [['parcels', 20, 90, 10], ['parts', 50, 80, 4], ['bottles', 100, 70, 5]], (goods, bad, hit, falseAlarm) => {
  const wins = bad * hit / 100;
  const mistakes = (1000 - bad) * falseAlarm / 100;
  return card(`Checking the ${goods}`, `A warehouse checks 1,000 ${goods}, of which ${bad} are damaged. A scanner sets aside anything it thinks is damaged.\n\nThe scanner catches ${hit}% of the damaged items. It also sets aside ${falseAlarm}% of the undamaged items by mistake. You pick one item at random from the ones set aside.`,
    'What’s the chance that the item you picked is actually damaged?',
    [fraction(wins, wins + mistakes), pct(hit), pct(bad / 10)],
    `The scanner catches ${hit}% of the ${bad} damaged items, which comes to ${wins}. It also sets aside ${falseAlarm}% of the ${1000 - bad} undamaged items. That adds ${mistakes} false alarms.\n\nYou’re choosing from ${wins} + ${mistakes} = ${wins + mistakes} items. Only ${wins} of them are damaged, so the chance is ${fraction(wins, wins + mistakes)}.`);
});

series(probability, 62, [['beads', 4, 6], ['socks', 3, 5], ['ribbons', 5, 7]], (item, r, b) => {
  const n = r + b;
  return card(`Picking two ${item}`, `A box contains ${r} red ${item} and ${b} blue ones. Without looking, you take one item at random. You keep it and then take another item at random from those still in the box.`,
    'What’s the chance you end up with one of each color?',
    [fraction(2 * r * b, n * (n - 1)), fraction(r * b, n * (n - 1)), fraction(2 * r * b, n * n)],
    `You can get red first and blue second. The chance is ${r}/${n} × ${b}/${n - 1} because only ${n - 1} items remain after your first pick.\n\nYou can also get blue first and red second, with a chance of ${b}/${n} × ${r}/${n - 1}. Each order gives ${fraction(r * b, n * (n - 1))}. Add those chances to get ${fraction(2 * r * b, n * (n - 1))}.`);
});

series(probability, 63, [
  ['Stage entrances', 'doors to enter through', 5],
  ['Sharing the stage', 'platforms to stand on', 8],
  ['Costume clash', 'costume designs to wear', 10],
], (title, item, n) =>
  card(title, `Three actors are rehearsing a scene. They each have the same ${n} ${item}. Each actor picks at random without knowing the others’ choices. Every option is equally likely, and the actors can pick the same one.`,
    'What’s the chance that at least two of the actors make the same choice?',
    [fraction(3 * n - 2, n * n), fraction(3, n), fraction(1, n * n)],
    `Start with the chance that all three choices are different. The first actor can choose anything. To avoid a match, the second has ${n - 1} options left and the third has ${n - 2}.\n\nThat gives ${n - 1}/${n} × ${n - 2}/${n} = ${fraction((n - 1) * (n - 2), n * n)} for three different choices. Subtract this from 1 to get ${fraction(3 * n - 2, n * n)} for at least one match.`));

series(probability, 64, [[4], [6], [8]], n =>
  card(`Two hidden ${n}-sided dice`, `A friend rolls two fair ${n}-sided dice behind a screen. Each die is numbered 1 to ${n}, and the rolls are independent.\n\nA light comes on whenever one or both dice show a 1. You see the light come on, but you can’t see the dice.`,
    'Given that the light came on, what’s the chance that both dice show a 1?',
    [fraction(1, 2 * n - 1), fraction(1, n), fraction(1, n * n)],
    `If the first die shows a 1, the second could show any of ${n} numbers. There are another ${n} pairs where the second die shows a 1, but the pair (1, 1) appears in both lists.\n\nCount it only once. That leaves ${n} + ${n} − 1 = ${2 * n - 1} equally likely pairs that turn on the light. Only one is a double 1, so the chance is 1/${2 * n - 1}.`));

series(probability, 65, [['cards', 6, 9, 1, 4], ['chips', 8, 10, 3, 5], ['tiles', 5, 6, 2, 8]], (items, a, n, b, m) =>
  card(`The box of gold ${items}`, `Box A holds ${n} ${items}, of which ${a} are gold. Box B holds ${m} ${items}, of which ${b === 1 ? 'one is' : b + ' are'} gold.\n\nA friend flips a fair coin to choose a box, then draws one item at random from that box. You see that the item is gold. You didn’t see which box your friend chose.`,
    'What’s the chance the gold item came from Box A?',
    [fraction(a * m, a * m + b * n), fraction(a, a + b), fraction(a, n)],
    `Imagine repeating the experiment with the same contents each time. On average, for every ${n * m} draws from Box A, you’d get ${a}/${n} × ${n * m} = ${a * m} gold items. The same number of draws from Box B would give ${b}/${m} × ${n * m} = ${b * n}.\n\nThe coin gives each box an equal chance, so it’s fair to compare equal numbers of draws. Of the ${a * m + b * n} gold items, ${a * m} came from Box A. That gives ${fraction(a * m, a * m + b * n)}.`));

series(probability, 66, [[3], [4], [6]], n =>
  card(`A choice of ${n} doors`, `A game show hides a prize behind one of ${n} doors, each equally likely. You choose a door but leave it closed.\n\nThe host knows where the prize is. After every guess, the host opens ${n === 3 ? 'one empty door' : (n - 2) + ' empty doors'} you didn’t choose. You can keep your original door or switch to the only other closed door.`,
    'If you always switch, what’s your chance of winning?',
    [fraction(n - 1, n), '1/2', fraction(1, n)],
    `Your first choice has a 1/${n} chance of being right. If you guessed right, switching loses the prize.\n\nIf you guessed wrong, the host has to leave the prize behind the only other closed door. Switching wins in every one of those cases, so your chance is 1 − 1/${n} = ${n - 1}/${n}.`));

series(probability, 67, [
  ['Three seeds', 'You plant three seeds. Each seed has a 40% chance of sprouting.', 'two seeds sprout', 'sprout', 40],
  ['Three shots', 'A player takes three shots. She has a 60% chance of scoring on each shot.', 'two shots go in', 'go in', 60],
  ['Three alarms', 'You test three alarms. Each alarm has a 30% chance of sounding during the test.', 'two alarms sound', 'sound', 30],
], (title, story, event, verb, p) => {
  const oneOrder = p * p * (100 - p) / 10000;
  return card(title, `${story} Each of the three results is independent of the others.`,
    `What’s the chance that exactly ${event}?`,
    [pct(3 * oneOrder), pct(oneOrder), pct(p * p / 100)],
    `Consider one possible order. The first two ${verb} and the third doesn’t. The chance of that is ${p}% × ${p}% × ${100 - p}% = ${pct(oneOrder)}.\n\nThe exception could come first, second or third. All three orders are equally likely, so the total chance is 3 × ${pct(oneOrder)} = ${pct(3 * oneOrder)}.`);
});

series(probability, 68, [['puzzles', 6, 2], ['parcels', 8, 3], ['tickets', 10, 4]], (items, n, k) => {
  const miss = fraction((n - k) * (n - k - 1), n * (n - 1));
  const hit = fraction(n * (n - 1) - (n - k) * (n - k - 1), n * (n - 1));
  return card(`Stars on the ${items}`, `A stall has ${n} ${items}. Exactly ${k} have a star on the back. Without seeing the backs, you choose two different ${items} at random. You win a prize if either or both have a star.`,
    'What’s the chance that you win a prize?',
    [hit, fraction(2 * k, n), fraction(k, n)],
    `You lose only if both picks are unmarked. There are ${n - k} unmarked items out of ${n} at first. If you take one, that leaves ${n - k - 1} unmarked items out of ${n - 1}.\n\nThe chance of losing is ${n - k}/${n} × ${n - k - 1}/${n - 1} = ${miss}. Subtract that from 1 to get the chance of winning, ${hit}.`);
});

series(probability, 69, [['tennis', 60], ['chess', 40], ['darts', 70]], (game, p) => {
  const sweep = p * p / 100;
  const decider = 2 * sweep * (100 - p) / 100;
  return card(`A ${game} match`, `You’re playing ${game} with a friend. The first person to win two games wins the match. Each game has a winner, and you have a ${p}% chance of winning any game regardless of the previous results.`,
    'What’s your chance of winning the match?',
    [pct(sweep + decider), pct(sweep), pct(p)],
    `You can win the first two games outright. The chance of that is ${p}% × ${p}% = ${pct(sweep)}.\n\nYou can also split the first two games and win the third. You could lose either of the first two games, so that gives 2 × ${p}% × ${100 - p}% × ${p}% = ${pct(decider)}.\n\nAdd the two ways to win the match. Your total chance is ${pct(sweep + decider)}.`);
});

series(probability, 70, [['lamp', 10, 30], ['pump', 20, 25], ['sensor', 40, 10]], (item, a, b) =>
  card(`When both ${item}s fail`, `Two ${item}s are due for inspection. One has a ${a}% chance of failing this week and the other has a ${b}% chance. You don’t know whether the two failures are linked.`,
    'What’s the highest possible chance that both fail this week?',
    [pct(Math.min(a, b)), pct(a * b / 100), pct(a + b)],
    `The more reliable ${item} has a ${Math.min(a, b)}% chance of failing. Both can fail only if that ${item} fails too, so the chance of both failing can’t exceed ${Math.min(a, b)}%.\n\nThat maximum is possible if the other ${item} always fails whenever the more reliable one does. Multiplying the two chances would assume the failures are independent.`));

// Statistics · reading a claim
const bars = (base, unit, ...values) => ({ base, unit, bars: values });

series(statistics, 1, [['Book sales', 80, 90, 100], ['Online orders', 90, 95, 100], ['Museum visits', 60, 80, 100]], (data, base, a, b) =>
  card(`${data} in June`, `A manager presents this chart of ${data.toLowerCase()} and says, “June’s bar is twice as long as May’s. We’ve doubled our numbers in a month!”`,
    'Why does the chart make the increase look so large?',
    [`The scale starts at ${base}, which exaggerates the difference.`, `June’s total is twice May’s total of ${a}.`, 'The chart uses a different unit for each bar.'],
    `The chart starts at ${base}. May’s bar shows only ${a} − ${base} = ${a - base} units above that point. June’s bar shows ${b} − ${base} = ${b - base} units.\n\nThe visible length doubled. For the actual count to double, June’s total would have to be 2 × ${a} = ${2 * a}. The label shows only ${b}.`,
    bars(base, '', ['May', a], ['June', b])));

series(statistics, 2, [
  ['A change in opinion', 'The share of residents who approve of the mayor', 40, 50],
  ['Voter turnout', 'The share of registered voters who voted', 60, 72],
  ['Renewing memberships', 'The share of members who renewed their subscriptions', 25, 40],
], (title, what, a, b) =>
  card(title, `${what} rose from ${a}% to ${b}%. A reporter wants to describe the size of that increase in percentage points.`,
    'How many percentage points did the figure rise?',
    [b - a, 100 * (b - a) / a, b],
    `To find the change in percentage points, subtract the old percentage from the new one. That gives ${b} − ${a} = ${b - a} percentage points.\n\nIf you divided this difference by the original ${a}%, you’d get the relative increase of ${100 * (b - a) / a}%. That answers a different question.`,
    bars(0, '%', ['Before', a], ['After', b])));

series(statistics, 3, [['tips', 4, 5, 6, 7, 48], ['fares', 8, 9, 10, 13, 60], ['bids', 7, 10, 12, 15, 81]], (what, a, b, c, d, e) =>
  card(`Five very different ${what}`, `A newspaper reports the average of five ${what}. One amount is much larger than the rest, so you want to compare the average with the median.\n\nThe five amounts are $${a}, $${b}, $${c}, $${d} and $${e}.`,
    'What is the median of these five amounts?',
    [money(c), money((a + b + c + d + e) / 5), money((a + e) / 2)],
    `The median is the middle amount when you put the values in order. They’re already in order here. Two amounts are below $${c} and two are above it, so the median is $${c}.\n\nThe unusually large amount of $${e} pulls the mean up to $${(a + b + c + d + e) / 5}, but it doesn’t change which amount is in the middle.`));

series(statistics, 4, [
  ['The writer’s newsletter', 'a local writer’s newsletter', 'enjoy reading that writer’s books', 94],
  ['The marathon club', 'a local marathon club', 'enjoy running', 89],
  ['The jazz festival', 'a jazz festival', 'like jazz', 85],
], (title, source, hobby, p) =>
  card(title, `The city wants to learn about residents’ interests. It invites people to take a survey, but the invitation goes out only through ${source}.\n\nOf the people who reply, ${p}% say they ${hobby}.`,
    'Which conclusion does the survey support?',
    [`${p}% of the people who replied ${hobby}.`, `Exactly ${p}% of all city residents ${hobby}.`, `At least ${p}% of all city residents ${hobby}.`],
    `The city heard from a group that was already likely to share this interest. Residents with other interests may never have seen the invitation.\n\nThe ${p}% figure describes the people who answered. It can’t tell you how common that interest is across the whole city.`));

series(statistics, 5, [['returns', 7, 100, 12, 300], ['faults', 6, 200, 20, 500], ['complaints', 9, 100, 27, 300]], (what, a, n, b, m) =>
  card(`Comparing ${what} at two stores`, `Two stores report their monthly figures. The East store recorded ${a} ${what} from ${n} orders. The West store recorded ${b} ${what} from ${m} orders.\n\nThe manager is concerned that West recorded more ${what}, but West also handled more orders.`,
    `Which store had more ${what} per 100 orders?`,
    a * m === b * n ? ['They are tied', 'East', 'West'] : a * m > b * n ? ['East', 'West', 'They are tied'] : ['West', 'East', 'They are tied'],
    `Compare the stores over the same number of orders. Divide each count by that store’s total orders and multiply by 100.\n\nEast had ${a} ÷ ${n} × 100 = ${100 * a / n} ${what} per 100 orders. West had ${b} ÷ ${m} × 100 = ${100 * b / m} per 100. ${a * m === b * n ? 'The two rates are equal.' : (a * m > b * n ? 'East' : 'West') + ' had the higher rate.'}`));

series(statistics, 6, [
  ['Ice cream and sunburn', 'ice cream sales', 'sunburns', 'hot weather', 'people buy more ice cream and spend more time out in the sun'],
  ['Hot drinks and heaters', 'hot drink sales', 'heater use', 'cold weather', 'people buy more hot drinks and turn on their heaters'],
  ['Tourists at the museum', 'hotel bookings', 'museum visits', 'the tourist season', 'more visitors need rooms and more people visit local attractions'],
], (title, a, b, cause, reason) =>
  card(title, `In the weeks when ${a} go up, the town also records an increase in ${b}. A reporter concludes that higher ${a} cause the rise in ${b}.`,
    'What should the editor point out before publishing that claim?',
    [`Both could rise because of ${cause}.`, 'When two figures rise together, one must cause the other.', `The rise in ${b} must cause the increase in ${a}.`],
    `One possible explanation is that during ${cause}, ${reason}. That would explain both increases.\n\nThe town’s records show that the figures move together. They don’t tell us whether either increase caused the other.`));

series(statistics, 7, [
  ['Reading time', 'minutes spent reading', 'minutes', 8, 12, 22],
  ['The team score', 'points scored', 'points', 10, 20, 60],
  ['A reading challenge', 'pages read', 'pages', 14, 16, 45],
], (title, what, unit, a, b, c) =>
  card(title, `The chart shows the number of ${what} by three students. A school newsletter gives Cleo’s result of ${c} ${unit} as the average for all three students.`,
    `What’s the actual mean number of ${unit} per student?`,
    [(a + b + c) / 3, b, c],
    `Add the three students’ results. Together they account for ${a} + ${b} + ${c} = ${a + b + c} ${unit}.\n\nDivide that total equally among the three students. The mean is ${a + b + c} ÷ 3 = ${(a + b + c) / 3} ${unit} per student.`,
    bars(0, '', ['Ava', a], ['Ben', b], ['Cleo', c])));

series(statistics, 8, [
  ['A favorite color', 'color', 'red', 'blue', 'gold', 42, 35],
  ['Travel preferences', 'way to travel', 'train', 'bus', 'bike', 46, 29],
  ['Drinks at lunch', 'drink', 'tea', 'juice', 'milk', 39, 33],
], (title, subject, a, b, c, x, y) =>
  card(title, `Everyone in a poll chose one favorite ${subject} from three options. After seeing the results, the organizer says, “A majority voted for ${a}.”`,
    'Which statement accurately describes the result?',
    ['The top choice fell short of a majority.', 'More than half the voters picked the top choice.', 'Two options tied for first place.'],
    `The most popular option got ${x}% of the votes. That’s more than either of the others received on its own.\n\nA majority requires more than 50% of all votes. The other options together received ${100 - x}%, so most voters actually chose something else.`,
    bars(0, '%', [a, x], [b, y], [c, 100 - x - y])));

series(statistics, 9, [['delays', 20, 12], ['breakdowns', 30, 24], ['cancellations', 80, 60]], (what, a, b) =>
  card(`Fewer ${what}`, `A bus company scheduled the same number of trips this month as last month. Last month it recorded ${a} ${what}. This month it recorded ${b}.`,
    `By what percentage did the number of ${what} fall?`,
    [pct(100 * (a - b) / a), pct(a - b), pct(100 * b / a)],
    `The company recorded ${a} − ${b} = ${a - b} fewer ${what}. To express the decrease as a percentage, compare the drop with the original count of ${a}.\n\nThe calculation is ${a - b} ÷ ${a} × 100 = ${pct(100 * (a - b) / a)}.`));

series(statistics, 10, [
  ['Parking at the station', 'A train station', 'parking spaces', 20, 8],
  ['Seats at the concert', 'A concert hall', 'seats', 40, 10],
  ['The bike rack', 'A bike rack', 'spaces', 16, 2],
], (title, place, unit, total, empty) =>
  card(title, `${place} has ${total} usable ${unit}. A display shows that ${empty} of them are empty. The manager wants to know how full the facility is.`,
    `What percentage of the ${unit} are in use?`,
    [pct(100 * (total - empty) / total), pct(100 * empty / total), pct(total - empty)],
    `Subtract the ${empty} empty ${unit} from the total. That leaves ${total} − ${empty} = ${total - empty} ${unit} in use.\n\nDivide by the total number of usable ${unit} and multiply by 100. That gives ${total - empty} ÷ ${total} × 100 = ${pct(100 * (total - empty) / total)}.`));

// Statistics · checking denominators, samples and scales

series(statistics, 31, [['schools', 30, 90, 70, 50], ['teams', 20, 60, 80, 85], ['classes', 40, 75, 60, 95]], (group, n, x, m, y) => {
  const first = n * x / 100;
  const second = m * y / 100;
  return card(`Exam results for two ${group}`, `Students from two ${group} take the same exam. In the first group, ${n} students take the exam and ${x}% pass. In the second group, ${m} students take it and ${y}% pass.\n\nSomeone suggests averaging the two percentages to find the overall pass rate.`,
    'What percentage of all the students passed the exam?',
    [pct((n * x + m * y) / (n + m)), pct((x + y) / 2), pct((n * y + m * x) / (n + m))],
    `The groups are different sizes, so count how many students passed in each one. In the first group, ${x}% of ${n} is ${first} students. In the second, ${y}% of ${m} is ${second} students.\n\nIn total, ${first + second} of the ${n + m} students passed. That gives an overall pass rate of ${pct(100 * (first + second) / (n + m))}.`);
});

series(statistics, 32, [['bicycle', 20], ['subscription', 30], ['textbook', 10]], (item, p) =>
  card(`A discount on a ${item}`, `A seller raises the price of a ${item} by ${p}%. A month later, the seller offers a ${p}% discount on the new price and claims that the two changes cancel each other out.`,
    'How does the discounted price compare with the original price?',
    [`${pct(p * p / 100)} lower`, 'Unchanged', `${pct(p * p / 100)} higher`],
    `Imagine the original price was $100. After the ${p}% increase it would cost $${100 + p}.\n\nThe discount applies to that higher price. It takes off ${p}% of $${100 + p}, or $${p + p * p / 100}. That leaves $${100 - p * p / 100}, which is ${pct(p * p / 100)} less than the original $100.`));

series(statistics, 33, [
  ['Customer support', 'average response time in minutes', 40, 50, 60],
  ['The ticket line', 'number of people waiting in line', 75, 80, 85],
  ['Orders at the bakery', 'number of orders per day', 100, 120, 150],
], (title, what, base, a, b) =>
  card(title, `A manager uses this chart to show how the ${what} changed. The second bar looks much longer than the first. You want to check the size of the increase using the numbers on the chart.`,
    'By what percentage did the figure increase from the old value to the new one?',
    [pct(100 * (b - a) / a), pct(100 * (b - a) / (a - base)), pct(100 * b / a)],
    `The increase was ${b} − ${a} = ${b - a}. Compare it with the original value of ${a}. The percentage increase is ${b - a} ÷ ${a} × 100 = ${pct(100 * (b - a) / a)}.\n\nThe scale starts at ${base}, so the first bar shows only ${a - base} units of the original ${a}. Comparing the visible lengths makes the increase look much larger.`,
    bars(base, '', ['Old', a], ['New', b])));

series(statistics, 34, [['retail sales', 120, 80], ['music sales', 150, 90], ['house prices', 200, 150]], (market, old, now) =>
  card(`A fall in ${market}`, `An index tracking ${market} fell from ${old} points to ${now} points. A columnist says that if the index goes up by the same percentage it fell, it will return to its old level.`,
    `To one decimal place, what percentage increase would take the index from ${now} back to ${old}?`,
    [pct(Number((100 * (old - now) / now).toFixed(1))), pct(Number((100 * (old - now) / old).toFixed(1))), pct(old - now)],
    `To recover, the index needs to gain ${old} − ${now} = ${old - now} points. This time it starts at ${now}, so divide by ${now} to measure the increase.\n\nThat gives ${old - now} ÷ ${now} × 100, or ${(100 * (old - now) / now).toFixed(1)}%. The same number of points is a larger percentage of the smaller starting value.`));

series(statistics, 35, [['cycling', 'walking', 65, 55], ['tea', 'juice', 75, 60], ['films', 'books', 80, 45]], (a, b, x, y) =>
  card(`Choosing ${a} and ${b}`, `A survey asks 100 people to tick all the things they enjoy. In the results, ${x} people chose ${a} and ${y} chose ${b}. An editor thinks the total is too high for a group of 100.`,
    `What’s the smallest possible number of people who chose both ${a} and ${b}?`,
    [x + y - 100, y, 0],
    `Of the 100 people, ${100 - x} didn’t pick ${a}. Even if all ${100 - x} of them picked ${b}, that still leaves ${y} − ${100 - x} = ${x + y - 100} people who picked ${b}.\n\nThose ${x + y - 100} people must also have picked ${a}. Any people who chose neither would make the overlap larger.`));

series(statistics, 36, [['subscribers', 100, 40, 32], ['voters', 200, 50, 45], ['graduates', 500, 100, 60]], (group, n, r, y) =>
  card(`A poll of ${group}`, `An organizer asks all ${n} ${group} whether they support a proposal. Of the ${r} people who reply, ${y} support it and ${r - y} oppose it. The organizer counts everyone who didn’t reply as an opponent.`,
    `What’s the highest percentage of all ${n} ${group} who could actually support the proposal?`,
    [pct(100 * (n - r + y) / n), pct(100 * y / r), pct(100 * y / n)],
    `We don’t know what the ${n - r} people who didn’t reply think. To find the highest possible support, suppose they all favor the proposal.\n\nThat gives ${y} + ${n - r} = ${n - r + y} supporters out of ${n}, or ${pct(100 * (n - r + y) / n)}. The actual level of support could be lower.`));

series(statistics, 37, [['repairs', 50, 20, 30], ['downloads', 30, 20, 40], ['rentals', 40, 10, 20]], (what, old, first, second) =>
  card(`Three months of ${what}`, `A company announces a jump in ${what} between February and March. Its announcement leaves out the figures for January. The chart shows all three months.`,
    'How does March compare with January?',
    [`March had ${Math.abs(second - old)} ${second > old ? 'more' : 'fewer'} ${what} than January.`, `March had ${second - first} more ${what} than January.`, 'Both months had the same total.'],
    `The company is right about the rise from ${first} in February to ${second} in March. But the starting point matters.\n\nJanuary had ${old} ${what} and March had ${second}. That means March had ${Math.abs(second - old)} ${second > old ? 'more' : 'fewer'} ${what} than January.`,
    bars(0, '', ['Jan', old], ['Feb', first], ['Mar', second])));

series(statistics, 38, [['cooking', 'recipes', 12, 3], ['fitness', 'workouts', 18, 6], ['language', 'lessons', 15, 5]], (topic, item, n, m) =>
  card(`Reviews of a ${topic} course`, `Thirty people started a ${topic} course. Only ${m} finished all ${n} ${item}.\n\nA reviewer asked just those ${m} people for their opinions. They all loved the course, so the reviewer wrote that everyone who started it was satisfied.`,
    'What’s the strongest reason to question the reviewer’s conclusion?',
    ['Some people may have left because they disliked the course.', 'Everyone who left must have disliked the course.', 'The completion rate proves the course was easy.'],
    `The reviewer heard from only ${m} of the 30 people who started. The other ${30 - m} might have had very different experiences.\n\nIf dissatisfaction made people more likely to leave, the survey would miss exactly the people most likely to give a poor review.`));

series(statistics, 39, [['cafés', 2], ['towns', 3], ['venues', 4]], (group, factor) =>
  card(`Sales in two ${group}`, `A designer uses two squares to compare sales in two ${group}. Sales in the second location are ${factor} times as high as in the first.\n\nTo show this, the designer multiplies both the width and the height of the first square by ${factor} to make the second one.`,
    'By what factor did the area of the square increase?',
    [`${factor * factor} times`, `${factor} times`, `${factor + 1} times`],
    `Imagine the first square measures 1 cm on each side. It covers 1 square centimeter.\n\nThe second square measures ${factor} cm on each side, so its area is ${factor} × ${factor} = ${factor * factor} square centimeters. The picture exaggerates the difference in sales.`));

series(statistics, 40, [['cereal', 'box', 100, 80, 4], ['coffee', 'bag', 200, 125, 6], ['rice', 'pack', 400, 200, 10]], (food, name, a, b, price) =>
  card(`A smaller ${name} of ${food}`, `A ${name} of ${food} used to contain ${a} grams and cost $${price}. The shop has changed the packaging. Each ${name} now contains ${b} grams, but the price is still $${price}.`,
    'How does the new price per gram compare with the old one?',
    [`It rises ${pct(100 * (a - b) / b)}`, `It rises ${pct(100 * (a - b) / a)}`, 'It stays the same'],
    `Convert $${price} to ${price * 100} cents. The old price per gram was ${price * 100} ÷ ${a} = ${price * 100 / a} cents. The new price is ${price * 100} ÷ ${b} = ${price * 100 / b} cents per gram.\n\nDivide the increase by the original price per gram. That gives a rise of ${pct(100 * (a - b) / b)}.`));

// Statistics · selection effects, aggregation and inference

series(statistics, 61, [['orders', 90, 80, 60, 50], ['repairs', 95, 85, 70, 60], ['cases', 80, 75, 40, 35]], (items, x, y, a, b) => {
  const east = (20 * x + 80 * a) / 100;
  const west = (80 * y + 20 * b) / 100;
  return card(`Two teams handling ${items}`, `Two teams, East and West, each handle 100 ${items}. A manager notices that East has a higher completion rate for both easy jobs and hard jobs.\n\nEast completes ${x}% of its 20 easy jobs and ${a}% of its 80 hard jobs.\n\nWest completes ${y}% of its 80 easy jobs and ${b}% of its 20 hard jobs.`,
    'What happens when you count all the jobs each team finishes?',
    [`West finishes ${west - east} more jobs overall`, `East finishes ${x - y} more jobs overall`, 'Both teams finish the same number of jobs'],
    `East completes ${x * 20 / 100} easy jobs and ${a * 80 / 100} hard jobs, for a total of ${east}. West completes ${y * 80 / 100} easy jobs and ${b * 20 / 100} hard jobs, for a total of ${west}.\n\nWest finishes ${west - east} more jobs because it has so many more easy jobs. This reversal of the pattern you see within each group is known as Simpson’s paradox.`);
});

series(statistics, 62, [['wages', 8, 5], ['savings', 6, 4], ['revenue', 12, 5]], (what, rise, inflation) =>
  card(`What can higher ${what} buy?`, `Over the past year, your ${what} went up by ${rise}%. The price of a fixed basket of goods went up by ${inflation}%. You want to know how much more you can buy now that prices have also risen.`,
    'By what percentage did your purchasing power increase, rounded to two decimal places?',
    [pct(Number((100 * (rise - inflation) / (100 + inflation)).toFixed(2))), pct(rise - inflation), pct(rise)],
    `Imagine you had $100 last year and a basket cost $100. This year you have $${100 + rise} and the same basket costs $${100 + inflation}.\n\nDivide $${100 + rise} by $${100 + inflation}. You can now buy about ${((100 + rise) / (100 + inflation)).toFixed(4)} baskets for every one you could buy last year. That’s an increase of ${(100 * (rise - inflation) / (100 + inflation)).toFixed(2)}%.`));

series(statistics, 63, [['cycle', 'bike', 30, 60, 60], ['drive', 'car', 40, 60, 120], ['row', 'rowing boat', 6, 12, 12]], (verb, mode, a, b, distance) =>
  card(`A round trip by ${mode}`, `You ${verb} to a destination and back along the same route without stopping. You average ${a} km/h on the way out and ${b} km/h on the way back. Your tracker reports the average of those two speeds.`,
    'What was your average speed for the whole trip, in kilometers per hour?',
    [2 * a * b / (a + b), (a + b) / 2, a],
    `Imagine going ${distance} km in each direction. The outward journey takes ${distance} ÷ ${a} = ${distance / a} hours. The return takes ${distance} ÷ ${b} = ${distance / b} ${distance === b ? 'hour' : 'hours'}.\n\nYou cover ${2 * distance} km in ${distance / a + distance / b} hours, so your average speed is ${2 * a * b / (a + b)} km/h. The slower part of the trip takes more time, so it has more influence on the average.`));

series(statistics, 64, [['products', 6, 75, 100], ['articles', 8, 50, 85], ['speeches', 5, 72, 80]], (items, n, avg, best) =>
  card(`A panel reviews ${n} ${items}`, `A panel scored ${n} ${items}. The mean score was ${avg} points. Before publishing the results, an editor removed the highest score of ${best} points and calculated a new mean.`,
    'What was the mean score after the editor removed the highest result?',
    [(n * avg - best) / (n - 1), avg, Number(((n * avg - best) / n).toFixed(2))],
    `Multiply the original mean by the number of scores to find the total. That gives ${n} × ${avg} = ${n * avg} points.\n\nRemoving ${best} points leaves ${n * avg - best} points across ${n - 1} scores. Divide by the new number of scores to get ${n * avg - best} ÷ ${n - 1} = ${(n * avg - best) / (n - 1)} points.`));

series(statistics, 65, [['cafés', 2, 8], ['kiosks', 4, 10], ['stores', 5, 20]], (group, n, m) =>
  card(`Opening new ${group}`, `A chain expanded from ${n} to ${m} ${group}. Before the expansion, average daily sales were $100 per location. Afterward, average daily sales were $120 per location.\n\nA headline says that every original location increased its sales by 20%.`,
    'Which statement about daily sales can you be sure of?',
    [`Total sales rose by $${120 * m - 100 * n}.`, 'Every original location gained exactly $20.', 'The median sales figure rose by 20%.'],
    `Before the expansion, total daily sales were ${n} × $100 = $${100 * n}. Afterward, they were ${m} × $120 = $${120 * m}. That’s an increase of $${120 * m - 100 * n}.\n\nThe average includes the new locations. Without individual sales figures, you can’t tell how each original location did or how the median changed.`));

series(statistics, 66, [['workshops', 80, 60, 10], ['clubs', 70, 50, 40], ['courses', 90, 60, 20]], (group, a, b, share) =>
  card(`A vote on new ${group}`, `A school polls equal numbers of juniors and seniors about adding new ${group}. The proposal has the support of ${a}% of juniors and ${b}% of seniors in the poll.\n\nAmong all eligible voters, only ${share}% are juniors. The remaining ${100 - share}% are seniors.`,
    'If each group votes as it did in the poll, what percentage of all eligible voters will support the proposal?',
    [pct(b + share * (a - b) / 100), pct((a + b) / 2), pct(a - share * (a - b) / 100)],
    `Picture 100 voters. Among the ${share} juniors, ${a}% would vote in favor, giving ${share * a / 100} votes. Among the ${100 - share} seniors, ${b}% would vote in favor, giving ${(100 - share) * b / 100} votes.\n\nTogether, that’s ${b + share * (a - b) / 100} votes out of 100. Averaging the two poll percentages would give juniors too much influence.`));

series(statistics, 67, [['headlines', 5], ['layouts', 10], ['slogans', 20]], (item, n) =>
  card(`Testing ${n} new ${item}`, `A marketing team tests ${n} new ${item} against the original. In reality, all the versions work equally well.\n\nEach test has a 5% chance of reporting an improvement just by luck. The tests are independent. The team plans to announce any positive results.`,
    'To the nearest percent, what’s the chance that at least one test reports an improvement?',
    [pct(Math.round(100 * (1 - 0.95 ** n))), pct(5 * n), '5%'],
    `Each test has a 95% chance of correctly finding no improvement. For all ${n} tests to do that, multiply ${n} copies of 0.95 together. That gives about ${pct(Math.round(100 * 0.95 ** n))}.\n\nEvery other outcome includes at least one false improvement. Subtract from 100% to get about ${pct(Math.round(100 * (1 - 0.95 ** n)))}.`));

series(statistics, 68, [['crashes', 8, 2], ['leaks', 12, 3], ['errors', 15, 3]], (type, x, y) =>
  card(`Preventing ${type}`, `A safety trial compares the number of ${type} per 1,000 uses of a device with and without a new safety feature. An advertisement claims that the feature reduces ${type} by ${pct(100 * (x - y) / x)}.`,
    `If the rates in the chart stay the same, how many fewer ${type} would you expect over 10,000 uses with the feature?`,
    [(x - y) * 10, 100 * (x - y) / x, x - y],
    `For every 1,000 uses, the count falls from ${x} to ${y}. That’s ${x - y} fewer ${type}.\n\nThere are ten groups of 1,000 in 10,000 uses. Multiply ${x - y} by 10 to get ${(x - y) * 10} fewer ${type}. The percentage in the ad measures the drop relative to the original count.`,
    bars(0, '', ['Without', x], ['With', y])));

series(statistics, 69, [['buses', 'a busy bus stop', 2, 10], ['elevators', 'a downtown hotel', 3, 9], ['trams', 'a tram stop', 4, 12]], (what, place, a, b) =>
  card(`The gap between ${what}`, `At ${place}, ${what} arrive in a repeating pattern. There’s a ${a}-minute gap between arrivals, then a ${b}-minute gap, then a ${a}-minute gap again, and so on.\n\nYou turn up at a random time. Every moment in the cycle is equally likely.`,
    `What’s the chance you arrive during one of the ${b}-minute gaps?`,
    [fraction(b, a + b), '1/2', fraction(a, a + b)],
    `One complete cycle lasts ${a} + ${b} = ${a + b} minutes. The longer gap takes up ${b} of those minutes, so the chance is ${fraction(b, a + b)}.\n\nThere are as many long gaps as short ones. You’re more likely to arrive during a long gap because it covers more of the cycle.`));

series(statistics, 70, [['test scores', 40, 80], ['ratings', 30, 60], ['lap times', 20, 90]], (what, a, b) =>
  card(`Combining two sets of ${what}`, `Two groups each report three ${what}. The first group’s median is ${a}. The second group’s median is ${b}. You don’t know the individual values.\n\nAn analyst averages those two medians and says the median for all six results must be ${(a + b) / 2}.`,
    'What can you conclude about the analyst’s answer?',
    ['That median is possible, but the figures don’t guarantee it.', 'Equal group sizes guarantee that median.', 'That median is impossible.'],
    `For six results, put them in order and average the third and fourth values. If the groups are (${a}, ${a}, ${a}) and (${b}, ${b}, ${b}), those middle values are ${a} and ${b}. Their mean is ${(a + b) / 2}.\n\nNow change the first group to (${a}, ${a}, ${b}). Both group medians stay the same, but the two middle values are now both ${b}. The combined median becomes ${b}.`));
