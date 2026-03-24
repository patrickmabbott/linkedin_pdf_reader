import axios from 'axios';

const apiBaseUrl = 'http://localhost:3000';

// Helper function to make a GET request to the API
async function get(endpoint, params) {
    try {
        return await axios.get(`${apiBaseUrl}${endpoint}`, { params });
    } catch (error) {
        return error.response;
    }
}

// Helper function to make a POST request to the API (currently not used)
// async function post(endpoint, data) {
//     try {
//         return await axios.post(`${apiBaseUrl}${endpoint}`, data);
//     } catch (error) {
//         return error.response;
//     }
// }

// Helper function to make a DELETE request to the API (currently not used)
// async function del(endpoint, params) {
//     try {
//         return await axios.delete(`${apiBaseUrl}${endpoint}`, { params });
//     } catch (error) {
//         return error.response;
//     }
// }

// Test suite
async function testApi() {
    try {
        // Use a test key that is unlikely to be used by others in manual testing.
        const TEST_KEY = 'TEST_KEY_903s37f'

        // Ensure the key is not present before running the tests
        await get('/delete', { key: TEST_KEY });
        //await del('/delete', { key: TEST_KEY });

        //Test missing keys

        // Test increment endpoint with missing key
        let response = await get('/increment', {});
        // let response = await post('/increment', {});
        // Only checking against status, as the message may change.
        if (response.status !== 400) {
            throw new Error('Increment endpoint missing key test failed');
        }

        // Test set endpoint with missing key
        response = await get('/set', { value: 10 });
        // response = await post('/set', { value: 10 });
        if (response.status !== 400) {
            throw new Error('Set endpoint missing key test failed');
        }

        // Ensure that the failed set request did not set the key
        response = await get('/get', { key: TEST_KEY });
        if (response.data !== `${TEST_KEY}: 0`) {
            throw new Error('Set endpoint missing key modification test failed');
        }
            

        // Test set endpoint with missing value
        response = await get('/set', { key: TEST_KEY });
        // response = await post('/set', { key: TEST_KEY });

        if (response.status !== 400) {
            throw new Error('Set endpoint missing value test failed');
        }

        // Test get endpoint with missing key
        response = await get('/get', {});
        if (response.status !== 400) {
            throw new Error('Get endpoint missing key test failed');
        }

        // Test delete endpoint with missing key
        response = await get('/delete', {});
        // response = await del('/delete', {});
        if (response.status !== 400) {
            throw new Error('Delete endpoint missing key test failed');
        }

        // Test increment endpoint
        response = await get('/increment', { key: TEST_KEY });
        // response = await post('/increment', { key: TEST_KEY });
        if (response.status !== 200) {
            throw new Error('Increment endpoint test failed');
        }

        // Test get endpoint
        response = await get('/get', { key: TEST_KEY });
        if (response.status !== 200 || response.data !== `${TEST_KEY}: 1`) {
            throw new Error('Get endpoint test failed');
        }

        // Test set endpoint
        response = await get('/set', { key: TEST_KEY, value: 10 });
        // response = await post('/set', { key: TEST_KEY, value: 10 });
        if(response.status !== 200) {
            throw new Error('Set endpoint test failed');
        }

        // Test get endpoint again
        response = await get('/get', { key: TEST_KEY });
        if (response.status !== 200 || response.data !== `${TEST_KEY}: 10`) {
            throw new Error('Get endpoint test failed');
        }

        // Test delete endpoint
        response = await get('/delete', { key: TEST_KEY });
        // response = await del('/delete', { key: TEST_KEY });
        if (response.status !== 200) {
            throw new Error('Delete endpoint test failed');
        }

        // Test get endpoint again
        response = await get('/get', { key: TEST_KEY });
        if (response.status !== 200 || response.data !== `${TEST_KEY}: 0`) {
            throw new Error('Get endpoint test failed');
        }
    } catch (error) {
        console.error('Test failed:', error.message);
    }
}

testApi();