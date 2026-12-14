const { test, expect } = require('@playwright/test');
const { BooksPage } = require('../pages/BooksPage');
const { BookPage } = require('../pages/BookPage');
const { NewBookPage } = require('../pages/NewBookPage');

//моки
const mockBooksList = (page, books) =>
  page.route('**/api/books', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(books) }));

const mockBooksListError = (page, status = 500) =>
  page.route('**/api/books', r => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify({ error: 'Oops' }) }));

const mockBook = (page, book) =>
  page.route('**/api/books/*', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(book) }));

const mockCreateBookSuccess = (page, book) =>
  page.route('**/api/books', r => {
    if (r.request().method() === 'POST') {
      return r.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify(book) });
    }
    r.continue();
  });

//BooksPage 
test('BooksPage 1. Пустой список', async ({ page }) => {
  await mockBooksList(page, []);
  const p = new BooksPage(page);
  await p.goto();
  await expect(p.empty).toBeVisible();
  await expect(p.items).toHaveCount(0);
  await expect(p.loading).toBeHidden();
  await expect(p.error).toBeHidden();
});

test('BooksPage 2. Две книги', async ({ page }) => {
  await mockBooksList(page, [
    { id: 1, title: 'Clean Code', author: 'Robert Martin', year: 2008 },
    { id: 2, title: 'DDD', author: 'Eric Evans', year: 2003 },
  ]);
  const p = new BooksPage(page);
  await p.goto();
  await expect(p.items).toHaveCount(2);
  await expect(p.getItemByTitle('Clean Code')).toContainText('Robert Martin');
  await expect(p.getItemByTitle('Clean Code')).toContainText('2008');
  await expect(p.getItemByTitle('DDD').getByTestId('book-link')).toHaveAttribute('href', '/book.html?id=2');
});

test('BooksPage 3. 500 ошибка', async ({ page }) => {
  await mockBooksListError(page, 500);
  const p = new BooksPage(page);
  await p.goto();
  await expect(p.error).toBeVisible();
  await expect(p.error).toHaveText('Не удалось загрузить книги');
  await expect(p.items).toHaveCount(0);
  await expect(p.loading).toBeHidden();
});

test('BooksPage 4. Клик по книге', async ({ page }) => {
  await mockBooksList(page, [{ id: 42, title: 'DDD', author: 'Eric Evans', year: 2003 }]);
  await mockBook(page, { id: 42, title: 'DDD', author: 'Eric Evans', year: 2003 });
  const p = new BooksPage(page);
  await p.goto();
  await p.openBook('DDD');
  await expect(page).toHaveURL(/\/book\.html\?id=42$/);
});

//BookPage
test('BookPage 1. Книга отображается полностью', async ({ page }) => {
  await mockBook(page, { id: 1, title: 'Clean Code', author: 'Robert Martin', year: 2008 });
  const p = new BookPage(page);
  await p.goto(1);
  await expect(p.title).toHaveText('Clean Code');
  await expect(p.author).toHaveText('Robert Martin');
  await expect(p.year).toHaveText('2008');
  await expect(p.content).toBeVisible();
  await expect(p.loading).toBeHidden();
  await expect(p.error).toBeHidden();
});

test('BookPage 2. Год отсутствует', async ({ page }) => {
  await mockBook(page, { id: 1, title: 'Test', author: 'Author', year: null });
  const p = new BookPage(page);
  await p.goto(1);
  await expect(p.year).toHaveText('—');
});

test('BookPage 3. Ссылка назад', async ({ page }) => {
  await mockBook(page, { id: 1, title: 'Test', author: 'Author', year: 2000 });
  await mockBooksList(page, []);
  const p = new BookPage(page);
  await p.goto(1);
  await p.backLink.click();
  await expect(page).toHaveURL(/\/books\.html$/);
});

//NewBookPage
test('NewBookPage 1. Успешное создание', async ({ page }) => {
  await mockCreateBookSuccess(page, { id: 3, title: 'DDD', author: 'Eric Evans', year: 2003 });
  await mockBooksList(page, []);
  const p = new NewBookPage(page);
  await p.goto();
  await p.fill({ title: 'DDD', author: 'Eric Evans', year: 2003 });
  await p.submitForm();
  await expect(page).toHaveURL(/\/books\.html$/);
});

test('NewBookPage 2. POST с правильным телом, year — число', async ({ page }) => {
  await mockCreateBookSuccess(page, { id: 3, title: 'DDD', author: 'Eric Evans', year: 2003 });
  await mockBooksList(page, []);
  const p = new NewBookPage(page);
  await p.goto();
  await p.fill({ title: 'DDD', author: 'Eric Evans', year: 2003 });

  const [req] = await Promise.all([
    page.waitForRequest(r => r.url().includes('/api/books') && r.method() === 'POST'),
    p.submitForm(),
  ]);
  const body = req.postDataJSON();
  expect(body.title).toBe('DDD');
  expect(body.author).toBe('Eric Evans');
  expect(body.year).toBe(2003);
});