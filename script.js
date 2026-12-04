const STORAGE_KEY = "entrelinhas-books";
const statuses = {
  want: "Quero ler",
  reading: "Lendo",
  read: "Lido"
};

const grid = document.querySelector("#book-grid");
const emptyState = document.querySelector("#empty-state");
const searchInput = document.querySelector("#search-input");
const statusFilter = document.querySelector("#status-filter");
const dialog = document.querySelector("#book-dialog");
const form = document.querySelector("#book-form");

let books = loadBooks();

function loadBooks() {
  try {
    const savedBooks = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(savedBooks) ? savedBooks.filter(isBook) : [];
  } catch (error) {
    console.error("Não foi possível carregar os livros salvos.", error);
    return [];
  }
}

function isBook(book) {
  return book && typeof book.id === "string" &&
    typeof book.title === "string" && typeof book.author === "string" &&
    Object.hasOwn(statuses, book.status);
}

function saveBooks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
  } catch (error) {
    console.error("Não foi possível salvar os livros.", error);
    window.alert("Não foi possível salvar suas alterações. Verifique o espaço disponível no navegador.");
    return false;
  }
  return true;
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function renderBooks() {
  const query = searchInput.value.trim().toLocaleLowerCase("pt-BR");
  const selectedStatus = statusFilter.value;
  const visibleBooks = books.filter(book => {
    const matchesText = `${book.title} ${book.author}`.toLocaleLowerCase("pt-BR").includes(query);
    return matchesText && (selectedStatus === "all" || book.status === selectedStatus);
  });

  grid.innerHTML = visibleBooks.map(book => {
    const cover = book.image
      ? `<img src="${escapeHTML(book.image)}" alt="Capa de ${escapeHTML(book.title)}" loading="lazy">`
      : `<span class="cover-placeholder">${escapeHTML(book.title)}</span>`;
    const rating = Number.isInteger(book.rating) && book.rating >= 1 && book.rating <= 5
      ? `<div class="book-rating" aria-label="Avaliação: ${book.rating} de 5 estrelas">${[1, 2, 3, 4, 5].map(star => `<span class="${star <= book.rating ? "star-filled" : ""}">★</span>`).join("")}</div>`
      : "";
    const review = book.review
      ? `<div class="book-review"><p>${escapeHTML(book.review)}</p></div>`
      : "";

    return `<article class="book-card">
      <div class="book-cover">${cover}</div>
      <div class="book-info">
        <h3 class="book-title">${escapeHTML(book.title)}</h3>
        <p class="book-author">${escapeHTML(book.author)}</p>
        <span class="status-pill status-${book.status}">${statuses[book.status]}</span>
        ${rating}
        ${review}
      </div>
      <div class="book-actions">
        <button class="book-action edit-book" type="button" data-book-id="${escapeHTML(book.id)}"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="m10.8 2.2 3 3-8.6 8.6-3.5.5.5-3.5zM9.3 3.7l3 3"/></svg> Editar</button>
        <button class="book-action delete-book" type="button" data-book-id="${escapeHTML(book.id)}"><svg aria-hidden="true" viewBox="0 0 16 16"><path d="M2.5 4h11M6 4V2.5h4V4m2.5 0-.7 9.5H4.2L3.5 4m3 2v5m3-5v5"/></svg> Excluir</button>
      </div>
    </article>`;
  }).join("");

  document.querySelector("#total-count").textContent = books.length;
  document.querySelector("#read-count").textContent = books.filter(book => book.status === "read").length;
  document.querySelector("#reading-count").textContent = books.filter(book => book.status === "reading").length;
  document.querySelector("#wishlist-count").textContent = books.filter(book => book.status === "want").length;
  document.querySelector(".summary").hidden = books.length === 0;

  emptyState.hidden = visibleBooks.length > 0;
  grid.hidden = visibleBooks.length === 0;
  document.querySelector("#empty-description").textContent = books.length
    ? "Nenhum livro encontrado."
    : "Nenhum livro adicionado ainda. Comece adicionando seu primeiro livro!";
}

function openForm(book) {
  form.reset();
  document.querySelector("#book-id").value = book?.id || "";
  document.querySelector("#book-title").value = book?.title || "";
  document.querySelector("#book-author").value = book?.author || "";
  document.querySelector("#book-image").value = book?.image || "";
  document.querySelector("#book-status").value = book?.status || "want";
  document.querySelector("#book-review").value = book?.review || "";
  if (book?.rating) {
    const ratingInput = document.querySelector(`#rating-${book.rating}`);
    if (ratingInput) ratingInput.checked = true;
  }
  document.querySelector("#dialog-title").textContent = book ? "Editar Livro" : "Adicionar Livro";
  document.querySelector("#submit-book").textContent = book ? "Atualizar" : "Adicionar";
  dialog.showModal();
  document.querySelector("#book-title").focus();
}

function closeForm() {
  dialog.close();
}

document.querySelectorAll("[data-open-book-form]").forEach(button => {
  button.addEventListener("click", () => openForm());
});

document.querySelector(".close-dialog").addEventListener("click", closeForm);
document.querySelector(".cancel-dialog").addEventListener("click", closeForm);
document.querySelector(".clear-rating").addEventListener("click", () => {
  const selectedRating = form.querySelector('input[name="rating"]:checked');
  if (selectedRating) selectedRating.checked = false;
});
dialog.addEventListener("click", event => {
  if (event.target === dialog) closeForm();
});
searchInput.addEventListener("input", renderBooks);
statusFilter.addEventListener("change", renderBooks);

form.addEventListener("submit", event => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const id = document.querySelector("#book-id").value;
  const selectedRating = form.querySelector('input[name="rating"]:checked');
  const book = {
    id: id || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`),
    title: document.querySelector("#book-title").value.trim(),
    author: document.querySelector("#book-author").value.trim(),
    image: document.querySelector("#book-image").value.trim(),
    status: document.querySelector("#book-status").value,
    rating: selectedRating ? Number(selectedRating.value) : 0,
    review: document.querySelector("#book-review").value.trim()
  };
  const previousBooks = books;
  books = id ? books.map(existingBook => existingBook.id === id ? book : existingBook) : [book, ...books];
  if (!saveBooks()) {
    books = previousBooks;
    return;
  }
  closeForm();
  renderBooks();
});

grid.addEventListener("click", event => {
  const button = event.target.closest("button[data-book-id]");
  if (!button) return;

  const book = books.find(item => item.id === button.dataset.bookId);
  if (!book) return;
  if (button.classList.contains("edit-book")) {
    openForm(book);
    return;
  }
  if (button.classList.contains("delete-book") && window.confirm(`Excluir "${book.title}" da sua estante?`)) {
    const previousBooks = books;
    books = books.filter(item => item.id !== book.id);
    if (!saveBooks()) books = previousBooks;
    renderBooks();
  }
});

renderBooks();
