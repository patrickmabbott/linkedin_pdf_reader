const request = require('supertest');
const app = require('./index'); // Ensure the Express app is exported in 'index.js'

// In-memory storage for artworks, consistent with the original implementation
let artworks = [];

beforeEach(() => {
    // Reset the artworks array before each test to ensure test isolation
    artworks = [];
});

/**
 * Helper function to add test artwork to the in-memory array.
 * @param {string} title - The title of the artwork.
 * @param {string} artist - The artist of the artwork.
 * @param {number} year - The year the artwork was created.
 * @param {string} medium - The medium of the artwork.
 * @param {string} description - The description of the artwork.
 * @returns {Object} The new artwork object.
 */
function addTestArtwork(title, artist, year, medium, description) {
    const newArtwork = {
        id: artworks.length + 1,
        title: title,
        artist: artist,
        year: year,
        medium: medium,
        description: description,
    };
    artworks.push(newArtwork);
    return newArtwork;
}

describe('Virtual Art Gallery API', () => {
    afterAll(async () => {
        // Close the server after running tests
        await app.close();
    });

    describe('POST /api/artworks', () => {
        test('should respond with the created artwork', async () => {
            const newArtwork = {
                title: 'POST Test Artwork',
                artist: 'POST Test Artist',
                year: 2022,
                medium: 'Oil',
                description: 'This is a test artwork for POST',
            };

            const response = await request(app)
                .post('/api/artworks')
                .send(newArtwork)
                .expect(200);

            expect(response.body).toHaveProperty('id');
            expect(response.body.title).toBe(newArtwork.title);
            expect(response.body.artist).toBe(newArtwork.artist);
            expect(response.body.year).toBe(newArtwork.year);
            expect(response.body.medium).toBe(newArtwork.medium);
            expect(response.body.description).toBe(newArtwork.description);
        });

        test('should respond with a 400 error for invalid data', async () => {
            const response = await request(app).post('/api/artworks').send({}).expect(400);
            expect(response.body.error).toBe('Invalid data');
        });
    });

    describe('GET /api/artworks', () => {
        test('should respond with all artworks', async () => {
            const testArtwork = addTestArtwork('GET_ALL Test Artwork', 'GET_ALL Test Artist', 2023, 'Acrylic', 'Test description for GET ALL');
            const response = await request(app).get('/api/artworks').expect(200);

            expect(response.body.length).toBe(1);
            expect(response.body[0]).toHaveProperty('id', testArtwork.id);
        });
    });

    describe('GET /api/artworks/:id', () => {
        test('should respond with the specified artwork by ID', async () => {
            const testArtwork = addTestArtwork('GET_ID Test Artwork', 'GET_ID Test Artist', 2022, 'Watercolor', 'Test description for GET by ID');
            const response = await request(app).get(`/api/artworks/${testArtwork.id}`).expect(200);

            expect(response.body).toHaveProperty('id', testArtwork.id);
            expect(response.body.title).toBe(testArtwork.title);
        });

        test('should respond with a 404 error if artwork is not found', async () => {
            const response = await request(app).get('/api/artworks/999').expect(404);
            expect(response.body.error).toBe('Artwork not found');
        });
    });

    describe('DELETE /api/artworks/:id', () => {
        test('should delete the specified artwork by ID', async () => {
            const testArtwork = addTestArtwork('DELETE Test Artwork', 'DELETE Test Artist', 2021, 'Digital', 'Test description for DELETE');
            const response = await request(app).delete(`/api/artworks/${testArtwork.id}`).expect(200);

            expect(response.body.message).toBe('Artwork deleted successfully');
        });

        test('should respond with a 404 error if artwork to delete is not found', async () => {
            const response = await request(app).delete('/api/artworks/999').expect(404);
            expect(response.body.error).toBe('Artwork not found');
        });
    });

    describe('GET /api/artworks/filter', () => {
        test('should filter artworks by artist name', async () => {
            const testArtwork = addTestArtwork('FILTER Test Artwork', 'FILTER Test Artist', 2022, 'Mixed Media', 'Test description for FILTER by artist');
            const response = await request(app).get('/api/artworks/filter?artist=FILTER Test Artist').expect(200);

            expect(response.body.length).toBe(1);
            expect(response.body[0].artist).toBe(testArtwork.artist);
        });

        test('should filter artworks by year', async () => {
            const testArtwork = addTestArtwork('FILTER Test Artwork by Year', 'FILTER Year Artist', 2022, 'Ink', 'Test description for FILTER by year');
            const response = await request(app).get('/api/artworks/filter?year=2022').expect(200);

            expect(response.body.length).toBe(1);
            expect(response.body[0].year).toBe(testArtwork.year);
        });

        test('should return an empty array if no artworks match the filter', async () => {
            const response = await request(app).get('/api/artworks/filter?artist=Nonexistent Artist').expect(200);
            expect(response.body.length).toBe(0);
        });
    });
});
