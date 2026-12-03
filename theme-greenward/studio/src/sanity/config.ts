import { assist } from "@sanity/assist";
import { codeInput } from "@sanity/code-input";
import { dashboardTool, projectInfoWidget, projectUsersWidget } from "@sanity/dashboard";
import { table } from "@sanity/table";
import { visionTool } from "@sanity/vision";
import { VscSymbolColor } from "react-icons/vsc";
import { defineConfig, type DocumentPluginOptions } from "sanity";
import { vercelWidget } from "sanity-plugin-dashboard-widget-vercel";
import { media } from "sanity-plugin-media";
import { simplerColorInput } from "sanity-plugin-simpler-color-input";

import { presentation } from "./presentation";
import { schemaTypes } from "./schemaTypes";
import { SINGLETON_BLOCKED_ACTIONS, SINGLETONS } from "./singletons";
import { structure } from "./structure";
import { StyleguideTool } from "./ui/StyleguideTool";
import "./schemaTypes/objects/richText/editor.css";

interface SanityConfigOptions {
  projectId: string;
  dataset: string;
  apiVersion: string;
  basePath: string;
  productionUrl?: DocumentPluginOptions["productionUrl"];
}

export const createSanityConfig = ({
  projectId,
  dataset,
  apiVersion,
  basePath,
  productionUrl,
}: SanityConfigOptions) =>
  defineConfig({
    title: "Greenward",
    projectId,
    dataset,
    basePath,

    plugins: [
      structure,
      presentation,
      media(),
      dashboardTool({
        name: "deployment",
        title: "Deployment",
        widgets: [vercelWidget()],
      }),
      dashboardTool({
        name: "info",
        title: "Info",
        widgets: [projectInfoWidget(), projectUsersWidget()],
      }),
      visionTool({ defaultApiVersion: apiVersion }),
      assist(),
      codeInput(),
      table(),
      simplerColorInput({
        defaultColorFormat: "rgba",
        defaultColorList: [
          { label: "Paper", value: "#fbfefc" },
          { label: "Grass Primary", value: "#297c3b" },
          { label: "Grass Vivid", value: "#46a758" },
          { label: "Deep Forest", value: "#111c18" },
          { label: "Sage Muted", value: "#46574f" },
          { label: "Custom...", value: "custom" },
        ],
        enableSearch: true,
      }),
    ],

    tools: (prev) => [
      ...prev,
      {
        name: "styleguide",
        title: "Styleguide",
        icon: VscSymbolColor,
        component: StyleguideTool,
      },
    ],

    schema: {
      types: schemaTypes,
    },
    document: {
      productionUrl,
      singletons: SINGLETONS,
      // Native singletons only drop `duplicate`; a deleted or unpublished singleton breaks the production build.
      actions: (prev, context) => {
        if (context.singleton) {
          return prev.filter(
            ({ action }) => !action || !SINGLETON_BLOCKED_ACTIONS.includes(action),
          );
        }

        // Keep chat-gap strictly as private `drafts.*` documents so visitor questions are never exposed via anonymous GROQ.
        if (context.schemaType === "chat-gap") {
          return prev.filter(
            ({ action }) =>
              !action ||
              !["publish", "unpublish", "schedule", "duplicate"].includes(action),
          );
        }

        return prev;
      },
    },
  });
