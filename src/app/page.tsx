"use client";

import { FormEvent, useMemo, useState } from "react";

type Person = {
  name: string;
  initials: string;
  role: string;
  location: string;
  experience: string;
  availability: string;
  color: string;
  skills: string[];
  interests: string[];
  bio: string;
};

const people: Person[] = [
  {
    name: "Maya Chen",
    initials: "MC",
    role: "Senior Product Designer",
    location: "Toronto, Canada",
    experience: "7 years",
    availability: "Available now",
    color: "#ef8354",
    skills: ["product design", "figma", "user research", "design systems", "saas", "fintech"],
    interests: ["remote", "startup", "b2b"],
    bio: "Turns complex workflows into clear, thoughtful products for growing teams.",
  },
  {
    name: "Daniel Okafor",
    initials: "DO",
    role: "Frontend Engineer",
    location: "London, UK",
    experience: "6 years",
    availability: "Available in 2 weeks",
    color: "#2f6b4f",
    skills: ["react", "typescript", "next.js", "frontend", "javascript", "design systems"],
    interests: ["remote", "saas", "startup"],
    bio: "Builds fast, accessible interfaces and loves shipping polished user experiences.",
  },
  {
    name: "Sofia Alvarez",
    initials: "SA",
    role: "Growth Marketing Lead",
    location: "Madrid, Spain",
    experience: "8 years",
    availability: "Available now",
    color: "#d9a441",
    skills: ["growth", "marketing", "seo", "content", "analytics", "b2b"],
    interests: ["remote", "startup", "saas"],
    bio: "Uses customer insight and experimentation to build sustainable growth loops.",
  },
  {
    name: "Arjun Mehta",
    initials: "AM",
    role: "Full-stack Engineer",
    location: "Bangalore, India",
    experience: "5 years",
    availability: "Available in 1 month",
    color: "#6d5d9c",
    skills: ["react", "node.js", "typescript", "postgresql", "api", "fintech"],
    interests: ["remote", "startup", "b2b"],
    bio: "Comfortable across the stack, from database architecture to delightful interfaces.",
  },
  {
    name: "Emma Wilson",
    initials: "EW",
    role: "UX Researcher",
    location: "Melbourne, Australia",
    experience: "4 years",
    availability: "Available now",
    color: "#4d88b5",
    skills: ["user research", "interviews", "usability testing", "product", "analytics"],
    interests: ["remote", "health", "b2b"],
    bio: "Finds the human story behind the data and brings it into every product decision.",
  },
  {
    name: "Leo Martins",
    initials: "LM",
    role: "Product Manager",
    location: "Lisbon, Portugal",
    experience: "9 years",
    availability: "Available in 3 weeks",
    color: "#bd5c5c",
    skills: ["product", "strategy", "roadmaps", "b2b", "saas", "analytics"],
    interests: ["remote", "startup", "fintech"],
    bio: "Aligns customer needs, business goals, and engineering teams around clear outcomes.",
  },
];

const suggestedRequirements = [
  "React developer",
  "Product designer",
  "Remote",
  "5+ years",
  "Fintech",
  "Available now",
];

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9+.#]+/g, " ").trim();
}

function calculateMatch(person: Person, query: string) {
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) return 82;

  const words = normalizedQuery.split(" ").filter((word) => word.length > 1);
  const searchable = normalize(
    [person.role, person.location, person.experience, person.availability, person.bio, ...person.skills, ...person.interests].join(" "),
  );

  let matches = 0;
  for (const word of words) {
    if (searchable.includes(word)) matches += 1;
  }

  const phraseMatches = person.skills.filter((skill) => normalizedQuery.includes(skill)).length;
  const score = Math.min(98, Math.round(58 + (matches / Math.max(words.length, 1)) * 32 + phraseMatches * 3));
  return score;
}

export default function Home() {
  const [requirements, setRequirements] = useState("React developer, 5+ years, remote, fintech");
  const [submittedRequirements, setSubmittedRequirements] = useState(requirements);
  const [activeFilter, setActiveFilter] = useState("All");

  const rankedPeople = useMemo(() => {
    return people
      .map((person) => ({ person, match: calculateMatch(person, submittedRequirements) }))
      .sort((a, b) => b.match - a.match);
  }, [submittedRequirements]);

  const visiblePeople = rankedPeople.filter(({ person }) => {
    if (activeFilter === "All") return true;
    if (activeFilter === "Available now") return person.availability === "Available now";
    if (activeFilter === "Remote") return person.interests.includes("remote");
    return person.skills.some((skill) => skill.includes(activeFilter.toLowerCase()));
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmittedRequirements(requirements.trim());
  }

  function addRequirement(requirement: string) {
    setRequirements((current) => {
      if (current.toLowerCase().includes(requirement.toLowerCase())) return current;
      return current ? `${current}, ${requirement}` : requirement;
    });
  }

  return (
    <main>
      <nav className="nav">
        <a className="brand" href="#" aria-label="Matchly home">
          <span className="brand-mark">M</span>
          <span>matchly</span>
        </a>
        <div className="nav-links">
          <a href="#how-it-works">How it works</a>
          <a href="#results">Browse people</a>
          <button className="nav-button" type="button">Post a requirement</button>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span /> Requirements-led matching</div>
          <h1>Find the person who <em>fits</em> the brief.</h1>
          <p>
            Tell us what you need. Matchly turns your requirements into a ranked shortlist of people
            with the right skills, experience, and availability.
          </p>
          <div className="hero-proof">
            <div className="avatar-stack" aria-hidden="true">
              <span>MC</span><span>DO</span><span>SA</span>
            </div>
            <p><strong>2,400+ people</strong><br />ready to be discovered</p>
          </div>
        </div>

        <form className="requirement-card" onSubmit={handleSubmit}>
          <div className="card-heading">
            <div>
              <span className="step">01</span>
              <h2>Describe your ideal person</h2>
            </div>
            <span className="ai-badge">Smart match</span>
          </div>
          <label htmlFor="requirements">What are you looking for?</label>
          <textarea
            id="requirements"
            value={requirements}
            onChange={(event) => setRequirements(event.target.value)}
            placeholder="Example: Senior React developer, 5+ years, remote..."
          />
          <div className="suggestions">
            {suggestedRequirements.map((item) => (
              <button key={item} type="button" onClick={() => addRequirement(item)}>
                + {item}
              </button>
            ))}
          </div>
          <button className="match-button" type="submit">
            Find my closest matches <span>→</span>
          </button>
          <p className="privacy">No account needed. Your requirements stay private.</p>
        </form>
      </section>

      <section className="results-section" id="results">
        <div className="section-heading">
          <div>
            <span className="section-kicker">Your shortlist</span>
            <h2>Closest matches for your requirements</h2>
          </div>
          <p>Ranked by skills, experience, location, and availability.</p>
        </div>

        <div className="filter-row" aria-label="Filter matches">
          {["All", "Available now", "Remote", "React", "Product"].map((filter) => (
            <button
              key={filter}
              className={activeFilter === filter ? "active" : ""}
              type="button"
              onClick={() => setActiveFilter(filter)}
            >
              {filter}
            </button>
          ))}
        </div>

        <div className="people-grid">
          {visiblePeople.map(({ person, match }, index) => (
            <article className="person-card" key={person.name}>
              <div className="match-label">
                {index === 0 ? "Best match" : `${match}% match`}
              </div>
              <div className="person-top">
                <div className="portrait" style={{ background: person.color }}>
                  <span>{person.initials}</span>
                  <i />
                </div>
                <div>
                  <h3>{person.name}</h3>
                  <p>{person.role}</p>
                </div>
              </div>
              <p className="bio">{person.bio}</p>
              <div className="details">
                <span>⌖ {person.location}</span>
                <span>◷ {person.experience}</span>
                <span className="available">● {person.availability}</span>
              </div>
              <div className="skill-list">
                {person.skills.slice(0, 4).map((skill) => <span key={skill}>{skill}</span>)}
              </div>
              <button type="button" className="profile-button">
                View profile <span>↗</span>
              </button>
            </article>
          ))}
        </div>

        {visiblePeople.length === 0 && (
          <div className="empty-state">
            <span>⌕</span>
            <h3>No exact match in this filter</h3>
            <p>Try another filter or broaden your requirements.</p>
          </div>
        )}
      </section>

      <section className="how-section" id="how-it-works">
        <div className="how-heading">
          <span className="section-kicker">Simple by design</span>
          <h2>From brief to shortlist in seconds.</h2>
        </div>
        <div className="steps">
          <div><span>01</span><h3>Describe the need</h3><p>Enter skills, experience, location, or availability in plain language.</p></div>
          <div><span>02</span><h3>We score the fit</h3><p>Your brief is compared across every profile to surface the closest people.</p></div>
          <div><span>03</span><h3>Review your shortlist</h3><p>Explore ranked profiles and choose the person who feels right.</p></div>
        </div>
      </section>

      <footer>
        <a className="brand" href="#"><span className="brand-mark">M</span><span>matchly</span></a>
        <p>Better matches begin with a clearer brief.</p>
        <span>© 2026 Matchly</span>
      </footer>
    </main>
  );
}
