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

const firstPageProducts = [
  'Apple Juice (1000ml)',
  'Apple Pomace',
  'Banana Juice (1000ml)',
  'Basil Smoothie',
  'Berry Juice (1000ml)',
  'Best Juice Shop Salesman Artwork',
  'Bragă (500ml)',
  'Carrot Juice (1000ml)',
  'Dragonfruit Juice (500ml)',
  'Eggfruit Juice (500ml)',
  'Elderflower Cordial (500ml)',
  'Fruit Press',
  'Grape Juice (1000ml)',
  'Green Smoothie',
  'Juice Shop "Permafrost" 2020 Edition',
];

const secondPageProducts = [
  'Lemon Juice (500ml)',
  'Melon Bike (Comeback-Product 2018 Edition)',
  'Melon Juice (1000ml)',
  'OWASP Juice Shop "King of the Hill" Facemask',
  'OWASP Juice Shop CTF Girlie-Shirt',
  'OWASP Juice Shop Card (non-foil)',
  'OWASP Juice Shop Coaster (10pcs)',
  'OWASP Juice Shop Holographic Sticker',
  'OWASP Juice Shop Hoodie',
  'OWASP Juice Shop Iron-Ons (16pcs)',
  'OWASP Juice Shop LEGO™ Tower',
  'OWASP Juice Shop Logo (3D-printed)',
  'OWASP Juice Shop Magnets (16pcs)',
  'OWASP Juice Shop Mug',
  'OWASP Juice Shop Sticker Page',
];

test('CAT-11 Переход вперёд показывает диапазон и товары второй страницы', async ({ catalog }) => {
  const range = catalog.getByRole('status');
  const productNames = catalog.getByRole('article').locator('.name');

  await expect(range).toHaveText('1 – 15 of 46');
  await catalog.getByRole('button', { name: 'Next page', exact: true }).click();

  await expect(range).toHaveText('16 – 30 of 46');
  await expect(productNames).toHaveText(secondPageProducts, { useInnerText: true });
});

test('CAT-12 Возврат со второй страницы восстанавливает состав первой', async ({ catalog }) => {
  const range = catalog.getByRole('status');
  const productNames = catalog.getByRole('article').locator('.name');

  await expect(range).toHaveText('1 – 15 of 46');
  await catalog.getByRole('button', { name: 'Next page', exact: true }).click();
  await expect(range).toHaveText('16 – 30 of 46');
  await catalog.getByRole('button', { name: 'Previous page', exact: true }).click();

  await expect(range).toHaveText('1 – 15 of 46');
  await expect(productNames).toHaveText(firstPageProducts, { useInnerText: true });
});

test('CAT-13 На первой странице переход назад недоступен', async ({ catalog }) => {
  const previous = catalog.getByRole('button', { name: 'Previous page', exact: true });

  await expect(catalog.getByRole('status')).toHaveText('1 – 15 of 46');
  await expect(previous).toBeVisible();
  await expect(previous).toBeDisabled();
});

test('CAT-14 На последней странице переход вперёд недоступен', async ({ catalog }) => {
  const range = catalog.getByRole('status');
  const next = catalog.getByRole('button', { name: 'Next page', exact: true });

  await expect(range).toHaveText('1 – 15 of 46');
  for (const expectedRange of ['16 – 30 of 46', '31 – 45 of 46', '46 – 46 of 46']) {
    await next.click();
    await expect(range).toHaveText(expectedRange);
  }

  await expect(next).toBeVisible();
  await expect(next).toBeDisabled();
});

test('CAT-15 Изменение размера страницы обновляет диапазон и число товаров', async ({ catalog }) => {
  const range = catalog.getByRole('status');
  const pageSize = catalog.getByRole('combobox', { name: 'Items per page:', exact: true });
  const options = catalog.getByRole('listbox', { name: 'Items per page:', exact: true });
  const totalProducts = 46;

  await expect(range).toHaveText(/^\s*1\s*–\s*\d+\s+of\s+46\s*$/);
  await pageSize.press('Enter');
  const alternative = options.getByRole('option', { name: /^\d+$/, selected: false }).first();
  await expect(alternative).toBeVisible();
  const selectedSize = (await alternative.innerText()).trim();
  await alternative.click();

  const visibleProducts = Math.min(Number(selectedSize), totalProducts);
  await expect(pageSize).toHaveText(selectedSize);
  await expect(range).toHaveText(`1 – ${visibleProducts} of ${totalProducts}`);
  await expect(catalog.getByRole('article')).toHaveCount(visibleProducts);
});

const bananaReviewText = 'Fry liked it too.';

async function openBananaReviews(catalog) {
  const details = await openProductDetails(catalog, 'Banana Juice (1000ml)');
  const reviews = details.getByRole('button', { name: 'Reviews (1)', exact: true });
  await reviews.click();
  return { details, reviews };
}

test('CAT-16 В карточке видны автор, текст и счётчик отзывов', async ({ catalog }) => {
  const { details, reviews } = await openBananaReviews(catalog);

  await expect(reviews).toHaveAttribute('aria-expanded', 'true');
  await expect(details.getByText('bender@juice-sh.op', { exact: true })).toBeVisible();
  await expect(details.getByText(bananaReviewText, { exact: true })).toBeVisible();
});

test('CAT-17 Отзыв скрывается и появляется при повторном раскрытии', async ({ catalog }) => {
  const { details, reviews } = await openBananaReviews(catalog);
  const review = details.getByText(bananaReviewText, { exact: true });
  await expect(review).toBeVisible();

  await reviews.click();
  await expect(reviews).toHaveAttribute('aria-expanded', 'false');
  await expect(review).toBeHidden();

  await reviews.click();
  await expect(reviews).toHaveAttribute('aria-expanded', 'true');
  await expect(review).toBeVisible();
});

test('CAT-18 При смене товара с отзывом на товар без отзывов блок пуст', async ({ catalog }) => {
  const { details: banana } = await openBananaReviews(catalog);
  await expect(banana.getByText(bananaReviewText, { exact: true })).toBeVisible();
  await banana.getByRole('button', { name: 'Close Dialog', exact: true }).click();
  await expect(banana).toBeHidden();

  const details = await openProductDetails(catalog, 'Apple Pomace');
  const reviews = details.getByRole('button', { name: 'Reviews (0)', exact: true });
  await reviews.click();

  await expect(reviews).toHaveAttribute('aria-expanded', 'true');
  await expect(details.getByText('There is no review for this product yet.', { exact: true })).toBeVisible();
  await expect(details.getByText(bananaReviewText, { exact: true })).toBeHidden();
  await expect(details.getByRole('list')).toHaveCount(0);
});

test('CAT-19 Гость не может оценить полезность отзыва', async ({ catalog }) => {
  const { details } = await openBananaReviews(catalog);
  const helpful = details.getByRole('button', { name: 'Rate a helpful review', exact: true });

  await expect(helpful).toBeVisible();
  await expect(helpful).toBeDisabled();
});

test('CAT-20 С последней страницы максимальный размер показывает весь каталог', async ({ catalog }) => {
  const range = catalog.getByRole('status');
  const previous = catalog.getByRole('button', { name: 'Previous page', exact: true });
  const next = catalog.getByRole('button', { name: 'Next page', exact: true });
  const productNames = catalog.getByRole('article').locator('.name');
  const pageSize = catalog.getByRole('combobox', { name: 'Items per page:', exact: true });
  const options = catalog.getByRole('listbox', { name: 'Items per page:', exact: true });

  await expect(pageSize).toHaveText('15');
  await expect(range).toHaveText('1 – 15 of 46');
  await expect(productNames).toHaveCount(15);
  const allProducts = await productNames.allTextContents();

  for (const [expectedRange, productCount] of [
    ['16 – 30 of 46', 15],
    ['31 – 45 of 46', 15],
    ['46 – 46 of 46', 1],
  ]) {
    await next.click();
    await expect(range).toHaveText(expectedRange);
    await expect(productNames).toHaveCount(productCount);
    allProducts.push(...await productNames.allTextContents());
  }
  expect(new Set(allProducts).size).toBe(46);
  await expect(next).toBeDisabled();

  await pageSize.press('Enter');
  const maximum = options.getByRole('option').last();
  await expect(maximum).toHaveText('60');
  await maximum.click();

  await expect(pageSize).toHaveText('60');
  await expect(range).toHaveText('1 – 46 of 46');
  await expect(productNames).toHaveText(allProducts);
  await expect(previous).toBeDisabled();
  await expect(next).toBeDisabled();
});
