# Quote journey

Use Node 20+ and jsdom 26. From the repository root run

    deps=$(mktemp -d)
    npm install --prefix "$deps" --ignore-scripts jsdom@26
    NODE_PATH="$deps/node_modules" node tools/tests/quote-assistant.cjs

The tests run the public HTML and scripts offline. Fetch is mocked. No test leads are sent.
After deployment, check the builder at phone and desktop widths. Select online booking,
confirm the £425 handoff and edit the quote without losing the message. Verify a live
submission and inbox delivery only with permission.
