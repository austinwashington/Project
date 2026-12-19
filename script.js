const names = {
  redbull: "Red Bull",
  celsius: "Celsius"
};

const topics = [
  "Economic",
  "Legal",
  "Ethical",
  "Philanthropic",
  "Environmental"
];

const companyOptions = [
  ["all", "All"],
  ["redbull", "Red Bull"],
  ["celsius", "Celsius"]
];

const topicOptions = [
  ["all", "All"],
  ["Economic", "Econ"],
  ["Legal", "Legal"],
  ["Ethical", "Eth"],
  ["Philanthropic", "Phil"],
  ["Environmental", "Env"]
];

const banner = document.querySelector("#status");


const getElement = (selector) => document.querySelector(selector);


function createElement(tagName, className, html) {
  const element = document.createElement(tagName);

  if (className) {
    element.className = className;
  }

  if (html != null) {
    element.innerHTML = html;
  }

  return element;
}


const escapeText = (text) =>
  String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");


const formatMoney = (number) => "$" + number.toFixed(2);


async function loadData(files) {
  banner.textContent = "Loading data…";

  try {
    const results = await Promise.all(
      files.map(async (fileName) => {
        const response = await fetch(fileName);

        if (!response.ok) {
          throw new Error(fileName + " returned " + response.status);
        }

        return response.json();
      })
    );

    banner.textContent = "";
    return results;
  } catch (error) {
    banner.textContent = "Could not load data (" + error.message + "). Open this site through a local server such as VS Code Live Server, not by double-clicking the file.";
    return null;
  }
}


function createFilterGroup(containerSelector, options, onChange) {
  const container = getElement(containerSelector);
  let selectedValue = "all";

  options.forEach(([value, label]) => {
    const button = createElement(
      "button",
      "fbtn" + (value === "all" ? " active" : ""),
      label
    );

    button.type = "button";
    button.setAttribute("aria-pressed", value === "all");

    button.onclick = () => {
      selectedValue = value;

      container.querySelectorAll("button").forEach((otherButton) => {
        const isSelected = otherButton === button;
        otherButton.classList.toggle("active", isSelected);
        otherButton.setAttribute("aria-pressed", isSelected);
      });

      onChange();
    };

    container.append(button);
  });

  return () => selectedValue;
}


function createTag(company) {
  return '<span class="tag ' + company + '">' + (names[company] || company) + "</span>";
}


async function initializeCSR() {
  const results = await loadData(["data.json"]);

  if (!results) {
    return;
  }

  const facts = results[0];
  const list = getElement("#flist");
  const count = getElement("#fcount");
  const search = getElement("#fsearch");

  function renderFacts() {
    const selectedCompany = getCompany();
    const selectedTopic = getTopic();
    const searchText = search.value.trim().toLowerCase();

    const shownFacts = facts.filter((fact) => {
      const matchesCompany =
        selectedCompany === "all" || fact.company === selectedCompany;

      const matchesTopic =
        selectedTopic === "all" || fact.topic === selectedTopic;

      const searchableText = [
        fact.headline,
        fact.detail,
        fact.source,
        fact.topic,
        fact.type
      ].join(" ").toLowerCase();

      const matchesSearch =
        searchText === "" || searchableText.includes(searchText);

      return matchesCompany && matchesTopic && matchesSearch;
    });

    count.textContent = "Showing " + shownFacts.length + " of " + facts.length;
    list.innerHTML = "";

    if (shownFacts.length === 0) {
      const emptyMessage = createElement(
        "p",
        "empty",
        "No facts match. Clear the search or pick a different filter."
      );
      list.append(emptyMessage);
    }

    shownFacts.forEach((fact) => {
      const row = createElement("article", "fact " + fact.company, `
        <div class="tags">
          ${createTag(fact.company)}
          <span class="tag">${fact.topic}</span>
          <span class="tag ${fact.type.toLowerCase()}">${fact.type}</span>
          <span class="tag">${fact.year}</span>
        </div>
        <h3>${escapeText(fact.headline)}</h3>
        <p class="detail" hidden>${escapeText(fact.detail)}</p>
        <p class="source">Source: ${escapeText(fact.source)}</p>
      `);

      const button = createElement("button", "factbtn", "Show detail");
      button.type = "button";
      button.setAttribute("aria-expanded", "false");

      button.onclick = () => {
        const detail = row.querySelector(".detail");
        detail.hidden = !detail.hidden;

        button.textContent = detail.hidden ? "Show detail" : "Hide detail";
        button.setAttribute("aria-expanded", !detail.hidden);
      };

      row.append(button);
      list.append(row);
    });
  }

  const getCompany = createFilterGroup("#cf", companyOptions, renderFacts);
  const getTopic = createFilterGroup("#tf", topicOptions, renderFacts);

  search.addEventListener("input", renderFacts);
  renderFacts();
}


async function initializeCards(fileName, createCard) {
  const results = await loadData([fileName]);

  if (!results) {
    return;
  }

  const items = results[0];
  const grid = getElement("#cgrid");

  function renderCards() {
    grid.innerHTML = "";

    items.forEach((item) => {
      if (getCompany() === "all" || item.company === getCompany()) {
        grid.append(createCard(item));
      }
    });
  }

  const getCompany = createFilterGroup("#cf", companyOptions, renderCards);
  renderCards();
}


function initializePeople() {
  initializeCards("people.json", (person) => {
    const initials = person.name
      .split(" ")
      .map((word) => word[0])
      .join("");

    return createElement("article", "card " + person.company, `
      <div class="avatar ${person.company}" aria-hidden="true">${initials}</div>
      ${createTag(person.company)}
      <h3>${escapeText(person.name)}</h3>
      <p class="role">${escapeText(person.role)}</p>
      <p class="since">${escapeText(person.since)}</p>
      <p>${escapeText(person.detail)}</p>
      <p class="source">Source: ${escapeText(person.source)}</p>
    `);
  });
}


function initializeProducts() {
  initializeCards("products.json", (product) => {
    return createElement("article", "card " + product.company, `
      ${createTag(product.company)}
      <h3>${escapeText(product.name)}</h3>
      <p class="price">${formatMoney(product.price)}</p>
      <p><strong>Key features:</strong> ${escapeText(product.features)}</p>
      <p><strong>Made / sold:</strong> ${escapeText(product.origin)}</p>
      <p><strong>Impact:</strong> ${escapeText(product.impact)}</p>
      <p class="source">Sources: ${escapeText(product.source)}</p>
    `);
  });
}


async function initializeCompare() {
  const results = await loadData(["data.json", "products.json"]);

  if (!results) {
    return;
  }

  const facts = results[0];
  const products = results[1];
  const year = 2026;

  const founded = {
    redbull: 1984,
    celsius: 2004
  };

  const employees = {
    redbull: 21924,
    celsius: 1721
  };

  function calculateAveragePrice(company) {
    const companyProducts = products.filter(
      (product) => product.company === company
    );
    const total = companyProducts.reduce((sum, product) => sum + product.price, 0);
    return total / companyProducts.length;
  }

  function countClaimsAndRecords(company) {
    const companyFacts = facts.filter((fact) => fact.company === company);

    let claimCount = 0;
    let recordCount = 0;

    companyFacts.forEach((fact) => {
      if (fact.type === "Claim") {
        claimCount++;
      }

      if (fact.type === "Record") {
        recordCount++;
      }
    });

    return claimCount + " / " + recordCount;
  }

  function countFactsByTopic(company) {
    const topicCounts = [];

    topics.forEach((topic) => {
      const count = facts.filter(
        (fact) => fact.company === company && fact.topic === topic
      ).length;

      topicCounts.push(topic.slice(0, 5) + ": " + count);
    });

    return topicCounts.join(" · ");
  }

  const rows = [
    ["Employees", (company) => employees[company].toLocaleString()],
    ["Years in business", (company) => year - founded[company]],
    [
      "Avg product price",
      (company) => formatMoney(calculateAveragePrice(company))
    ],
    ["Claims vs records (claims / records)", countClaimsAndRecords],
    ["Facts by topic", countFactsByTopic]
  ];

  const extras = [
    ["Annual revenue", {
      redbull: "EUR 12.196 billion (2025)",
      celsius: "Over $1.3 billion"
    }],
    ["Caffeine per standard can", {
      redbull: "80 mg (8.4 fl oz)",
      celsius: "200 mg (12 fl oz)"
    }],
    ["Global reach", {
      redbull: "178 countries; 13.969 billion cans sold in 2025",
      celsius: "U.S., expanding internationally via PepsiCo"
    }]
  ];

  const body = getElement("#cbody");

  function addRow(label, valueFunction, className) {
    const row = createElement("tr", className, `
      <th scope="row">${label}</th>
      <td>${valueFunction("redbull")}</td>
      <td>${valueFunction("celsius")}</td>
    `);

    body.append(row);
  }

  rows.forEach(([label, valueFunction]) => {
    addRow(label, valueFunction);
  });

  body.append(createElement("tr", "group", `
    <th colspan="3" scope="colgroup">Team extras</th>
  `));

  extras.forEach(([label, values]) => {
    addRow(label, (company) => values[company]);
  });

  getElement("#cnote").textContent =
    "Extras sources: Red Bull Company Profile; Celsius Executive Management; Celsius Form 10-K/A (SEC.gov); Red Bull Energy Drink Ingredients. Years in business counted from founding to 2026.";
}


const THEME_STORAGE_KEY = "site-theme";

function getSavedTheme() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) || "light";
  } catch (error) {
    return "light";
  }
}

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";

  const button = document.querySelector("#theme-toggle");
  if (button) {
    button.setAttribute("aria-pressed", isDark ? "true" : "false");
    button.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    button.title = isDark ? "Switch to light mode" : "Switch to dark mode";
    button.textContent = isDark ? "Light" : "Dark";
  }
}

function setTheme(theme) {
  applyTheme(theme);

  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (error) {
    // The theme still works for this page if storage is unavailable.
  }
}

function initializeThemeToggle() {
  applyTheme(getSavedTheme());

  let button = document.querySelector("#theme-toggle");

  if (!button) {
    button = document.createElement("button");
    button.id = "theme-toggle";
    button.type = "button";
    button.className = "theme-toggle";

    const header = document.querySelector(".sh");
    if (header) {
      header.append(button);
    } else {
      document.body.prepend(button);
    }
  }

  button.onclick = () => {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
  };

  applyTheme(getSavedTheme());
}

initializeThemeToggle();

window.addEventListener("storage", (event) => {
  if (event.key === THEME_STORAGE_KEY) {
    applyTheme(event.newValue === "dark" ? "dark" : "light");
  }
});


const pages = {
  csr: initializeCSR,
  people: initializePeople,
  products: initializeProducts,
  compare: initializeCompare
};

const currentPage = document.body.dataset.page;

if (pages[currentPage]) {
  pages[currentPage]();
}
