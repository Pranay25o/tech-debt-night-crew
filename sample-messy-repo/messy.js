var userName = "Pranay";
console.log("Debug: loading user", userName);

function calculateTotal(price, tax) {
    var total = price + tax;
    return total;
}

var result = calculateTotal(100, 18);
console.log("Final result:", result);
