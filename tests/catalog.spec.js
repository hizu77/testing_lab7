import { test, expect } from './catalog-fixture.js';

test('CAT-01 Гость видит список товаров', async ({ catalog }) => {
  await expect(catalog.getByText('All Products', { exact: true })).toBeVisible();
  await expect(catalog.getByRole('article').filter({
    has: catalog.getByText('Apple Juice (1000ml)', { exact: true }),
  })).toBeVisible();
  await expect(catalog.getByRole('status')).toHaveText(/\d+\s*–\s*\d+\s+of\s+\d+/);
});

test('CAT-02 В списке отображаются название, цена и изображение товара', async ({ catalog }) => {
  const name = 'Banana Juice (1000ml)';
  const product = catalog.getByRole('article').filter({
    has: catalog.getByText(name, { exact: true }),
  });
  const image = product.getByRole('img', { name, exact: true });

  await expect(product.getByText(name, { exact: true })).toBeVisible();
  await expect(product.getByText('1.99¤', { exact: true })).toBeVisible();
  await expect(image).toBeVisible();
  await expect(image).toHaveJSProperty('complete', true);
  await expect.poll(() => image.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
});

test('CAT-03 В списке различаются состояния наличия товара', async ({ catalog }) => {
  await catalog.getByRole('combobox', { name: 'Items per page:' }).press('Enter');
  await catalog.getByRole('listbox', { name: 'Items per page:' }).getByRole('option').last().click();

  const available = catalog.getByRole('article').filter({
    has: catalog.getByText('Apple Juice (1000ml)', { exact: true }),
  });
  const lowStock = catalog.getByRole('article').filter({
    has: catalog.getByText('Best Juice Shop Salesman Artwork', { exact: true }),
  });
  const soldOut = catalog.getByRole('article').filter({
    has: catalog.getByText('OWASP Juice Shop "King of the Hill" Facemask', { exact: true }),
  });

  await expect(available).toBeVisible();
  await expect(available.getByRole('complementary')).toHaveCount(0);
  await expect(lowStock.getByText('Only 1 left', { exact: true })).toBeVisible();
  await expect(soldOut.getByText('Sold Out', { exact: true })).toBeVisible();
});

async function selectLanguage(catalog, language) {
  await catalog.getByRole('button', { name: 'Language selection menu' }).click();
  await catalog.getByText(language, { exact: true }).click();
}

async function checkLocalizedCatalog(catalog, labels) {
  await expect(catalog.getByText(labels.heading, { exact: true })).toBeVisible();

  const lowStock = catalog.getByRole('article').filter({
    has: catalog.getByText('Best Juice Shop Salesman Artwork', { exact: true }),
  });
  await expect(lowStock.getByText(labels.stock, { exact: true })).toBeVisible();

  const name = 'Banana Juice (1000ml)';
  await catalog.getByText(name, { exact: true }).click();
  const details = catalog.getByRole('dialog');
  await expect(details.getByRole('heading', { name, exact: true })).toBeVisible();
  await expect(details.getByRole('button', { name: labels.reviews })).toBeVisible();
  await expect(details.getByRole('button', { name: 'Close Dialog' })).toHaveText(labels.close);
}

// В меню Juice Shop первая буква названия русского языка — латинская P.
const russianOption = 'Pусский';

test('CAT-04 При переключении на русский локализуется каталог', async ({ catalog }) => {
  await selectLanguage(catalog, russianOption);

  await checkLocalizedCatalog(catalog, {
    heading: 'Все товары',
    stock: 'Осталось только 1',
    reviews: /^Отзывы \(\d+\)$/,
    close: /Закрыть$/,
  });
});

test('CAT-05 При возврате на английский восстанавливаются подписи каталога', async ({ catalog }) => {
  await selectLanguage(catalog, russianOption);
  await expect(catalog.getByText('Все товары', { exact: true })).toBeVisible();

  await selectLanguage(catalog, 'English');

  await checkLocalizedCatalog(catalog, {
    heading: 'All Products',
    stock: 'Only 1 left',
    reviews: /^Reviews \(\d+\)$/,
    close: /Close$/,
  });
});

function catalogProduct(catalog, name) {
  return catalog.getByRole('article').filter({
    has: catalog.getByText(name, { exact: true }),
  });
}

async function openProductDetails(catalog, name) {
  await catalogProduct(catalog, name).getByRole('button', {
    name: 'Click for more information about the product',
    exact: true,
  }).click();

  const details = catalog.getByRole('dialog').filter({
    has: catalog.getByRole('button', { name: 'Close Dialog', exact: true }),
  });
  await expect(details.getByRole('heading', { name, exact: true })).toBeVisible();
  return details;
}

test('CAT-06 В карточке отображаются данные выбранного товара', async ({ catalog }) => {
  const name = 'Banana Juice (1000ml)';
  const details = await openProductDetails(catalog, name);
  const image = details.getByRole('img', { name, exact: true });

  await expect(details.getByText('1.99¤', { exact: true })).toBeVisible();
  await expect(details.getByText('Monkeys love it the most.', { exact: true })).toBeVisible();
  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute('src', /\/banana_juice\.jpg$/);
  await expect(image).toHaveJSProperty('complete', true);
  await expect.poll(() => image.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
});

test('CAT-07 Закрытие карточки сохраняет вторую страницу каталога', async ({ catalog }) => {
  const name = 'Lemon Juice (500ml)';
  const range = catalog.getByRole('status');
  const secondPage = /^\s*16\s*–\s*30\s+of\s+\d+\s*$/;

  await catalog.getByRole('button', { name: 'Next page', exact: true }).click();
  await expect(range).toHaveText(secondPage);

  const details = await openProductDetails(catalog, name);
  await details.getByRole('button', { name: 'Close Dialog', exact: true }).click();
  await expect(details).toBeHidden();

  await expect(range).toHaveText(secondPage);
  await expect(catalogProduct(catalog, name)).toBeVisible();
});

test('CAT-08 При открытии второй карточки отображаются данные второго товара', async ({ catalog }) => {
  const first = await openProductDetails(catalog, 'Apple Juice (1000ml)');
  await first.getByRole('button', { name: 'Close Dialog', exact: true }).click();
  await expect(first).toBeHidden();

  const name = 'Basil Smoothie';
  const second = await openProductDetails(catalog, name);
  const image = second.getByRole('img', { name, exact: true });
  await expect(second.getByText('2.99¤', { exact: true })).toBeVisible();
  await expect(second.getByText('A unique blend of fresh basil and ginger for a healthy kick.', {
    exact: true,
  })).toBeVisible();
  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute('src', /\/basil_smoothie\.jpg$/);
});

test('CAT-09 Открывается карточка выбранного распроданного товара', async ({ catalog }) => {
  const name = 'OWASP Juice Shop "King of the Hill" Facemask';
  await catalog.getByRole('button', { name: 'Next page', exact: true }).click();
  await expect(catalogProduct(catalog, name).getByText('Sold Out', { exact: true })).toBeVisible();

  await openProductDetails(catalog, name);
});

test('CAT-10 В карточке отображается количество бонусных баллов', async ({ catalog }) => {
  const details = await openProductDetails(catalog, 'Best Juice Shop Salesman Artwork');
  const bonus = details.getByLabel('Bonus points when buying the product', { exact: true });

  await expect(bonus.getByText('500', { exact: true })).toBeVisible();
});
