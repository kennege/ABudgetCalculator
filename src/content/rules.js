// Content for the budgeting-rule pages. Percentages come from presets.js so the
// page, the preset button and the worked example can never disagree.

import { presetById } from '../lib/presets.js';

export const SITE = 'https://abudgetcalculator.com';

const rule = (presetId, slug, extra) => ({ presetId, slug, preset: presetById(presetId), ...extra });

export const RULES = [
  rule('50-30-20', '50-30-20-budget-calculator', {
    title: '50/30/20 Budget Calculator: split your pay into needs, wants and savings',
    description: 'Free 50/30/20 budget calculator. Enter your pay and see how much goes to needs, wants and savings each pay, month and year. Change the percentages to suit you.',
    h1: '50/30/20 budget calculator',
    lede: 'Put half of your take-home pay towards needs, 30% towards wants and 20% towards savings and debt repayment. Enter your pay below to see the amounts.',
    about: [
      'The 50/30/20 rule is a simple way to divide your after-tax pay. It was popularised by Elizabeth Warren and Amelia Warren Tyagi in their book All Your Worth.',
      'Needs are the things you must pay to live and work: rent or mortgage, groceries, utilities, transport, insurance and minimum debt payments. Wants are everything optional, such as eating out, subscriptions, hobbies and holidays. The last 20% goes to savings and to paying debt down faster than the minimum.',
    ],
    fits: 'It suits people who want one easy rule and do not want to track every purchase. Check each month that your needs really fit inside 50%.',
    limits: 'In expensive cities, rent alone can use more than half of your pay. If that is you, try 60/20/20 or 70/20/10 and change the percentages above until they match your life. It also works from after-tax pay, so enter what lands in your account.',
    related: ['70-20-10', 'pay-yourself-first', 'six-jars'],
  }),
  rule('70-20-10', '70-20-10-budget-calculator', {
    title: '70/20/10 Budget Calculator: living, saving and giving or debt',
    description: 'Free 70/20/10 budget calculator. See how much of your pay goes to living costs, savings and giving or debt repayment each pay, month and year.',
    h1: '70/20/10 budget calculator',
    lede: 'Live on 70% of your take-home pay, save 20% and use the last 10% to give or pay down debt. Enter your pay below to see the amounts.',
    about: [
      'The 70/20/10 rule groups spending into three buckets. Seventy percent covers everything you spend day to day, both needs and wants. Twenty percent is saved or invested. The last ten percent is for giving to others or paying off debt.',
      'Because needs and wants share one bucket, it asks less of you than 50/30/20: there is no line to draw between a need and a want.',
    ],
    fits: 'It suits people who find the needs versus wants split fiddly, or who already give regularly or are paying off a loan.',
    limits: 'One big living bucket makes it easy to overspend without noticing. You can split Living into smaller buckets above, such as Rent, Food and Fun, and keep the total at 70%.',
    related: ['50-30-20', 'pay-yourself-first', 'six-jars'],
  }),
  rule('pay-yourself-first', 'pay-yourself-first-budget-calculator', {
    title: 'Pay Yourself First Budget Calculator: save before you spend',
    description: 'Free pay yourself first budget calculator. Move a share of every pay to savings first and see how much is left to spend each pay, month and year.',
    h1: 'Pay yourself first budget calculator',
    lede: 'Move 20% of each pay into savings as soon as you are paid, then spend the rest. Enter your pay below to see both amounts.',
    about: [
      'Paying yourself first means treating savings like a bill you pay before anything else, instead of saving whatever is left at the end of the pay cycle. There are only two buckets, so there is little to track.',
      'The 20% here is a starting point. Many people begin at 5% or 10% and raise it with each pay rise. Change the percentage above and the spending amount adjusts to match.',
    ],
    fits: 'It suits people who struggle to save what is left over, and anyone who wants a budget with almost no rules. Setting up an automatic transfer on pay day does most of the work.',
    limits: 'The spending bucket has to cover your bills as well as your fun, so it does not tell you whether your essentials fit. Split Spending into smaller buckets above if you want to see that.',
    related: ['50-30-20', '70-20-10', 'six-jars'],
  }),
  rule('six-jars', 'six-jars-budget-calculator', {
    title: 'Six Jars Budget Calculator: necessities, savings, play and giving',
    description: 'Free six jars budget calculator. Split your pay across necessities, long-term savings, financial freedom, education, play and giving, and see the amounts each pay.',
    h1: 'Six jars budget calculator',
    lede: 'Divide each pay into six jars: 55% for necessities and 10% each for long-term savings, financial freedom, education and play, with 5% for giving. Enter your pay below to see the amounts.',
    about: [
      'The jars system was popularised by T. Harv Eker in his book Secrets of the Millionaire Mind. Each jar has one job, so you can see at a glance what a given dollar is for.',
      'Necessities cover bills and basics. Long-term savings is for big purchases. Financial freedom is money you invest and leave alone. Education pays for courses and books. Play is guilt-free spending, and Giving is for gifts and donations.',
    ],
    fits: 'It suits people who like a clear purpose for each part of their pay, and who want guilt-free money to spend on themselves.',
    limits: 'Six buckets mean six transfers, so it takes a little more setup than the other rules. If 55% does not cover your necessities, raise it and lower the others. The percentages above are yours to change.',
    related: ['50-30-20', '70-20-10', 'pay-yourself-first'],
  }),
];

export const RULES_BY_PRESET = Object.fromEntries(RULES.map((r) => [r.presetId, r]));
export const EXAMPLE_NOTE = 'The example uses $4,000 a month after tax. Your own numbers appear above as soon as you enter your pay.';
