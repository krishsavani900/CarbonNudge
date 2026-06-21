#!/usr/bin/env python3
import os
import py_compile
import sys

backend_dir = os.path.dirname(os.path.abspath(__file__))
py_files = [f for f in os.listdir(backend_dir) if f.endswith('.py') and f != 'syntax_check.py']

errors = []
for py_file in sorted(py_files):
    filepath = os.path.join(backend_dir, py_file)
    try:
        py_compile.compile(filepath, doraise=True)
    except py_compile.PyCompileError as e:
        errors.append((py_file, str(e)))

if errors:
    print('=== Python Syntax Errors Found ===')
    for filename, error in errors:
        print(f'\n{filename}:')
        print(error)
    sys.exit(1)
else:
    print('✓ All Python files passed syntax check')
    print(f'Files checked: {len(py_files)}')
    for f in sorted(py_files):
        print(f'  - {f}')
