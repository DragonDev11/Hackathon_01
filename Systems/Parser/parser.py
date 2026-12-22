import json
from textwrap import indent

import pandas as pd
import os

PATH_MAX = 4096
FILENAME_MAX = 256

class ParseRequest:
    def __init__(self, path, sheet_name, objName, columns, startRow=0, startColumn=0, endColumn=0):
        self.path = path
        self.sheet_name = sheet_name
        self.objName = objName
        self.columns = columns
        self.startRow = startRow
        self.startColumn = startColumn
        self.endColumn = endColumn
        pass

class MapRequest:
    current_row = 0
    current_column = 0
    def __init__(self, values, objName, columns, startRow=0, startColumn=0, endColumn=0):
        self.values = values
        self.objName = objName
        self.columns = columns
        self.startRow = startRow
        self.startColumn = startColumn
        self.endColumn = endColumn
        self.current_row = startRow
        self.current_column = startColumn
        pass

    def mapToObjects(self):
        if self.startColumn < 0:
            self.startColumn = 0
        if (self.endColumn > 0):
            size = min(len(self.columns), self.endColumn - self.startColumn + 1)
        else:
            size = len(self.columns)

        objs = []
        for row in range(len(self.values)):
            if row < self.startRow:
                continue
            obj = Object(self.objName, {})
            for column in range(len(self.values[row])):
                if column + self.startColumn >= size or column < self.startColumn:
                    continue
                obj.fields[self.columns[column - self.startColumn]] = self.values[row][column]
            objs.append(obj)
        return objs


class Object:
    def __init__(self, name, fields):
        self.name = name
        self.fields = fields
        pass

def open_sheet(path : string, sheet : string):
    spreadsheet = pd.read_excel(path, sheet_name=sheet, engine="calamine")
    print(sheet)
    if (spreadsheet.empty):
        return None
    return spreadsheet

def parse_sheet(request : ParseRequest):
    spreadsheet = open_sheet(request.path, request.sheet_name)
    if spreadsheet.empty:
        return None
    m = MapRequest(spreadsheet.values, request.objName, request.columns, request.startRow, request.startColumn, request.endColumn);
    return extractObjects(m);

def extractObjects(mapToObj):
    return mapToObj.mapToObjects()

def is_valid_path(path : string):
    if len(path) >= PATH_MAX:
        return 0
    path_parts = path.split('.')
    if len(path_parts) != 2:
        return 0
    for part in path_parts:
        if len(part) >= FILENAME_MAX:
            return 0
    return 1

def parse_file(excelPath, sheetsPath, objectName="OBJECT", startRowIndex=0, startColumnIndex=0,  endColumnIndex=0):
    if not is_valid_path(excelPath) or not is_valid_path(sheetsPath):
        return None
    excelFile = pd.ExcelFile(excelPath)
    if not excelFile:
        print("Failed to open file or it may be emplty")
        return None

    file = open(sheetsPath, 'r')
    if not file:
        print("Failed to open file or it may be empty")
        return None
    wanted_sheets = []
    for line in file:
        sliced_line = line[:-1]
        wanted_sheets.append(sliced_line)
    sheets = excelFile.sheet_names
    parsed_sheets = {}
    if not sheets:
        print("excel file is empty")
        return
    for s in sheets:
        if s in wanted_sheets:
            print("found one")
            paReq = ParseRequest(excelPath, s, objectName, ["0","1","2","3","4","5","6","7","8","9"], startRowIndex, startColumnIndex, endColumnIndex)
            extracted_objects = parse_sheet(paReq);
            if not extracted_objects:
                continue
            parsed_sheets[s] = extracted_objects
    return parsed_sheets

parsed_file = parse_file("/home/dragon/DragonLab/Coding/Web/weBuild Hackathon/Hackathon_01/Ressources/ListEleve_20240408.xlsx", "classes.txt", "STUDENT", 18, 2)
if not parsed_file:
    exit()

with open("classes.json", "w", encoding="utf-8") as file:
    file.write("{\n")
    for sheet in parsed_file:
        json.dump(sheet, file, indent=4)
        file.write(":")
        for obj in parsed_file[sheet]:
            json.dump(obj.fields, file, ensure_ascii=False, indent=4)
            file.write(",\n")
        file.write(",\n")
    file.write("\n}")
