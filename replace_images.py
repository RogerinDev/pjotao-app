import re
import os
import glob

# Files to process
html_files = glob.glob('templates/**/*.html', recursive=True)

# URL matching regex
url_pattern = re.compile(r'https://lh3\.googleusercontent\.com/[^\'"\s]+')

for filepath in html_files:
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()

    # Look for googleusercontent URLs and replace them based on surrounding text/attributes
    def replacer(match):
        url = match.group(0)
        # We need to find if it's related to logo, camila, or roberto
        # Since regex replace only gives us the URL, let's just do a string replacement after finding all URLs
        return url

    urls = set(url_pattern.findall(content))
    for url in urls:
        # Determine what to replace it with by finding its context in the file
        idx = content.find(url)
        context_start = max(0, idx - 200)
        context_end = min(len(content), idx + len(url) + 200)
        context = content[context_start:context_end].lower()

        if 'logo' in context:
            content = content.replace(url, '/static/img/logo.png')
        elif 'elegant woman' in context or 'camila' in context:
            content = content.replace(url, '/static/img/camila.png')
        else:
            # Default to Roberto for any other avatar
            content = content.replace(url, '/static/img/roberto.png')

    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)

print("Images replaced in HTML files.")
