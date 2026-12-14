class NewBookPage {
  constructor(page) {
    this.page = page;
    this.title = page.getByTestId('title-input');
    this.author = page.getByTestId('author-input');
    this.year = page.getByTestId('year-input');
    this.submit = page.getByTestId('submit-btn');
    this.error = page.getByTestId('error');
  }
  async goto() { await this.page.goto('/new-book.html'); }
  async fill({ title, author, year }) {
    await this.title.fill(String(title));
    await this.author.fill(String(author));
    if (year !== undefined && year !== null) {
      await this.year.fill(String(year));
    }
  }
  async submitForm() { await this.submit.click(); }
}
module.exports = { NewBookPage };