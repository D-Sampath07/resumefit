import { tokenise } from "./text";

// [canonical name, aliases separated by "|"]. The canonical name also matches unless listed in EXACT_ONLY.
const DICTIONARY: [string, string][] = [
  ["JavaScript", "js|es6|ecmascript"],
  ["TypeScript", "ts"],
  ["Python", "python3"],
  ["Java", ""],
  ["C++", "cpp"],
  ["C#", "csharp"],
  ["C", "c programming|c language"],
  ["Go", "golang"],
  ["R", "r programming|rstudio"],
  ["Rust", ""],
  ["Kotlin", ""],
  ["Swift", ""],
  ["PHP", ""],
  ["Ruby", ""],
  ["Scala", ""],
  ["SQL", ""],
  ["HTML", "html5"],
  ["CSS", "css3"],
  ["React", "react.js|reactjs"],
  ["React Native", ""],
  ["Next.js", "nextjs"],
  ["Angular", "angularjs"],
  ["Vue", "vue.js|vuejs"],
  ["Tailwind CSS", "tailwind"],
  ["Node.js", "nodejs|node js"],
  ["Express", "express.js|expressjs"],
  ["Django", ""],
  ["Flask", ""],
  ["FastAPI", "fast api"],
  ["Spring Boot", "springboot|spring framework"],
  [".NET", "dotnet|asp.net"],
  ["REST APIs", "rest api|restful|restful api|restful apis"],
  ["GraphQL", ""],
  ["gRPC", ""],
  ["Microservices", "microservice|micro services"],
  ["MySQL", ""],
  ["PostgreSQL", "postgres"],
  ["MongoDB", "mongo"],
  ["Redis", ""],
  ["DynamoDB", "dynamo db"],
  ["Elasticsearch", "elastic search"],
  ["Firebase", ""],
  ["Kafka", "apache kafka"],
  ["RabbitMQ", ""],
  ["AWS", "amazon web services"],
  ["Azure", ""],
  ["GCP", "google cloud|google cloud platform"],
  ["Docker", ""],
  ["Kubernetes", "k8s"],
  ["Terraform", ""],
  ["Jenkins", ""],
  ["CI/CD", "ci cd|continuous integration|continuous delivery|continuous deployment"],
  ["GitHub Actions", ""],
  ["Git", "github|gitlab"],
  ["Linux", "unix"],
  ["Data Structures", "data structure|dsa"],
  ["Algorithms", "algorithm|dsa"],
  ["OOP", "object oriented|object oriented programming|oops"],
  ["System Design", ""],
  ["Distributed Systems", "distributed system"],
  ["Machine Learning", "ml"],
  ["Deep Learning", ""],
  ["NLP", "natural language processing"],
  ["Computer Vision", ""],
  ["LLMs", "llm|large language model|large language models"],
  ["TensorFlow", ""],
  ["PyTorch", ""],
  ["scikit-learn", "sklearn"],
  ["Pandas", ""],
  ["NumPy", ""],
  ["Spark", "apache spark|pyspark"],
  ["ROS 2", "ros2|ros"],
  ["OpenCV", ""],
  ["Unit Testing", "unit tests|unit test"],
  ["Agile", "scrum"],
];

/** Names that are also ordinary words or letters. Their canonical form is not matched directly. */
const EXACT_ONLY = new Set(["C", "Go", "R", "Express"]);

/** Case-sensitive patterns for ambiguous names when they appear in a list, such as "Java, Go, C". */
const LIST_PATTERNS: Record<string, RegExp> = {
  C: /(?:[,/(:]\s*C(?![\w+#&.'-])|(?<![\w.&-])C(?=\s*[,/)]))/g,
  Go: /(?:[,/(:]\s*Go(?![\w'-])(?=\s*(?:[,/).;]|$))|(?<![\w-])Go(?=\s*[,/)]))/gm,
  R: /(?:[,/(:]\s*R(?![\w&.'-])|(?<![\w.&-])R(?=\s*[,/)]))/g,
};

export const SKILL_NAMES = DICTIONARY.map(([name]) => name);

const ALIASES = new Map<string, string[]>(); // token phrase -> canonical names
let longest = 1;
for (const [name, aliases] of DICTIONARY) {
  const forms = aliases ? aliases.split("|") : [];
  if (!EXACT_ONLY.has(name)) forms.push(name);
  for (const form of forms) {
    const tokens = tokenise(form);
    longest = Math.max(longest, tokens.length);
    const key = tokens.join(" ");
    const names = ALIASES.get(key) ?? [];
    if (!names.includes(name)) ALIASES.set(key, [...names, name]);
  }
}

export interface SkillScan {
  skills: Map<string, number>; // canonical name -> occurrences
  rest: string[]; // tokens that are not part of a skill
}

/** Finds skills by whole tokens, longest phrase first, so "java" never matches "javascript". */
export function scanSkills(text: string): SkillScan {
  const tokens = tokenise(text);
  const skills = new Map<string, number>();
  const rest: string[] = [];
  const add = (name: string) => skills.set(name, (skills.get(name) ?? 0) + 1);

  for (let i = 0; i < tokens.length; ) {
    let used = 0;
    for (let size = Math.min(longest, tokens.length - i); size > 0; size--) {
      const names = ALIASES.get(tokens.slice(i, i + size).join(" "));
      if (names) {
        names.forEach(add);
        used = size;
        break;
      }
    }
    if (used) i += used;
    else rest.push(tokens[i++]);
  }

  for (const [name, pattern] of Object.entries(LIST_PATTERNS)) {
    const count = text.match(pattern)?.length ?? 0;
    for (let i = 0; i < count; i++) add(name);
  }
  return { skills, rest };
}
