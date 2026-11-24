import json, re

try:
    with open(r'C:\Users\privl\.gemini\antigravity\brain\3ebb6a6d-b859-44ac-85f8-8ef8532bb30f\.system_generated\logs\transcript.jsonl', 'r', encoding='utf-8') as f:
        for line in f:
            if 'youtu' in line:
                obj = json.loads(line)
                content = str(obj.get('content', ''))
                links = re.findall(r'https?://[^\s\"\'\\]*youtu[^\s\"\'\\]*', content)
                for l in set(links):
                    if not any(x in l for x in ['CaptainLights', '1OxclHz8tHc', 'TEjBeKAea8M', '_c2jCxcinLw', 'PLTLqOekyWwAOWl9_93m66zrEd0spIBLtf']):
                        print(l)
except Exception as e:
    print('Error:', e)
