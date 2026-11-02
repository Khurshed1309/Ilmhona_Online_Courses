const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();
async function main() {
  // Check a lesson with more tests
  const steps = await p.lessonStep.findMany({ 
    where: { stepType: 'CODE_PRACTICE' },
    take: 10
  });
  for (const step of steps) {
    if (step.testCases) {
      const tests = JSON.parse(step.testCases);
      const pub = tests.filter(t => !t.isHidden);
      const hid = tests.filter(t => t.isHidden);
      console.log(`Step: "${step.title}" | Total: ${tests.length} | Public: ${pub.length} | Hidden: ${hid.length}`);
      if (pub.length > 0) console.log('  First public input:', JSON.stringify(pub[0].input));
    }
  }
  await p.$disconnect();
}
main().catch(console.error);
