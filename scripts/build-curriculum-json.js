const fs = require('fs');
const path = require('path');
const ts = require('typescript');

function transpileAndRequire(filePath) {
  const tsCode = fs.readFileSync(filePath, 'utf8');
  const jsCode = ts.transpileModule(tsCode, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    }
  }).outputText;

  const m = new module.constructor();
  m.paths = module.paths;
  m._compile(jsCode, filePath);
  return m.exports;
}

try {
  console.log('Compiling curriculum data...');
  const typesMod = transpileAndRequire(path.join(__dirname, '../src/data/curriculum/types.ts'));
  const week1 = transpileAndRequire(path.join(__dirname, '../src/data/curriculum/week1.ts'));
  const week2 = transpileAndRequire(path.join(__dirname, '../src/data/curriculum/week2.ts'));
  const week3 = transpileAndRequire(path.join(__dirname, '../src/data/curriculum/week3.ts'));
  const week4 = transpileAndRequire(path.join(__dirname, '../src/data/curriculum/week4.ts'));
  const week5 = transpileAndRequire(path.join(__dirname, '../src/data/curriculum/week5.ts'));
  const week6 = transpileAndRequire(path.join(__dirname, '../src/data/curriculum/week6.ts'));
  const week7 = transpileAndRequire(path.join(__dirname, '../src/data/curriculum/week7.ts'));
  const week8 = transpileAndRequire(path.join(__dirname, '../src/data/curriculum/week8.ts'));

  const allLessons = [
    ...week1.week1Lessons,
    ...week2.week2Lessons,
    ...week3.week3Lessons,
    ...week4.week4Lessons,
    ...week5.week5Lessons,
    ...week6.week6Lessons,
    ...week7.week7Lessons,
    ...week8.week8Lessons,
  ];

  console.log(`Successfully compiled ${allLessons.length} lessons!`);
  
  // Verify counts
  let totalExamples = 0;
  let totalTasks = 0;
  let totalQuiz = 0;
  let totalHw = 0;

  allLessons.forEach((l) => {
    totalExamples += l.examples?.length || 0;
    totalTasks += l.practiceTasks?.length || 0;
    totalQuiz += l.quiz?.length || 0;
    totalHw += l.homework?.length || 0;
  });

  console.log(`Statistics across all 24 lessons:`);
  console.log(`- Code Examples: ${totalExamples}`);
  console.log(`- Practice Tasks: ${totalTasks}`);
  console.log(`- Quiz Questions: ${totalQuiz}`);
  console.log(`- Homework Assignments: ${totalHw}`);

  const outPath = path.join(__dirname, '../src/data/curriculum-compiled.json');
  fs.writeFileSync(outPath, JSON.stringify(allLessons, null, 2), 'utf8');
  console.log(`Saved compiled curriculum to ${outPath}`);
} catch (err) {
  console.error('Error compiling curriculum:', err);
  process.exit(1);
}
