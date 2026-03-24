const person = {
    "firstname": "John",
    "lastname": "Smith",
    "dateOfBirth": "1985-03-04",
    "ssn": "123...",
    "foo":"x",
    "bar":"y",
    "paymentInformation": {
        "cardNumber": "4242-...",
        "expiration": "2025/05",
        "ccv": "123",
        "zipCode": "94123"
    },
    "addresses": [
        {
            "name": "billing",
            "street": "1000 2nd street",
            "city": "San Francisco",
            "zip": "94000",
            "state": "CA"
        }
    ],
};

const keys = ["firstname", "dateOfBirth", "ssn", "cardNumber", "ccv"];
const label = '[hidden]'


function recurse(json, keys) {
    for(property in json) {
        const curValue = json[property];
        //If it's an object, I need to recurse into that.
        if(curValue instanceof Object) {
            recurse(json[property], keys);
        }

        // Similar if it's an array of objects.
        else if(curValue instanceof Array) {
            for(entry in curValue) {
                if(entry instanceof Object) {
                    recurse(json[property], keys);
                }
            }
        } else if(keys.includes(property)) {
            json[property] = 'hidden';
        }

        // If it's neither, we can probably just check it and possibly set to hidden

    }

    

}

function obfuscate(json, properties) {

    const obfuscated = {
        ...json
    };

    recurse(obfuscated, keys);
    return obfuscated;
} 


const result = obfuscate(person, keys)
console.log(`The result is ${JSON.stringify(result)}`)